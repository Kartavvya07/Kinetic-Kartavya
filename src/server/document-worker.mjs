import { parentPort, workerData } from 'node:worker_threads';
let extractor;
const MODEL = 'Xenova/all-MiniLM-L6-v2';
const REVISION = '751bff37182d3f1213fa05d7196b954e230abad9';
parentPort.on('message', async (request) => {
  try {
    if (request.type === 'embed') {
      if (!extractor) {
        const { pipeline, env } = await import('@huggingface/transformers');
        env.cacheDir = workerData.cache;
        env.allowLocalModels = false;
        env.backends.onnx.logLevel = 'fatal';
        extractor = await pipeline('feature-extraction', MODEL, {
          revision: REVISION, dtype: 'q8', device: 'cpu',
          session_options: { intraOpNumThreads: 1, interOpNumThreads: 1 },
        });
      }
      const result = await extractor(request.texts, { pooling: 'mean', normalize: true });
      parentPort.postMessage({ value: result.tolist() });
      return;
    }
    const data = new Uint8Array(request.data);
    let text = '';
    if (request.extension === 'pdf') {
      if (Buffer.from(data.subarray(0, 5)).toString() !== '%PDF-') throw Error();
      const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const loading = getDocument({ data, isEvalSupported: false, useSystemFonts: false,
        disableFontFace: true, useWorkerFetch: false, verbosity: 0, stopAtErrors: true });
      try {
        const pdf = await loading.promise;
        if (pdf.numPages > 100) throw Error();
        for (let n = 1; n <= pdf.numPages; n++) {
          const page = await pdf.getPage(n);
          const content = await page.getTextContent();
          text += content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('') + '\n\n';
          if (text.length > 60000) throw Error();
          page.cleanup();
        }
      } finally { await loading.destroy(); }
    } else if (request.extension === 'docx') {
      const { unzipSync, strFromU8 } = await import('fflate');
      const { load } = await import('cheerio');
      const files = unzipSync(data, { filter: entry => {
        if (entry.name !== 'word/document.xml') return false;
        if (entry.originalSize > 1000000) throw Error();
        return true;
      }});
      if (!files['word/document.xml'] || files['word/document.xml'].length > 1000000) throw Error();
      const xml = strFromU8(files['word/document.xml']);
      if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error();
      const $ = load(xml, { xml: true });
      text = $('w\\:p').map((_, p) => $(p).find('w\\:t').map((_, t) => $(t).text()).get().join('')).get().join('\n');
    } else {
      text = new TextDecoder('utf-8', { fatal: true }).decode(data);
      if (text.includes('\0')) throw Error();
    }
    text = text.trim();
    if (!text || text.length > 60000) throw Error();
    parentPort.postMessage({ value: text });
  } catch (error) {
    // Never log parser/provider errors: they can contain private document text.
    if (request.type !== 'embed' && ['ERR_MODULE_NOT_FOUND', 'MODULE_NOT_FOUND'].includes(error?.code)) {
      parentPort.postMessage({ error: 'Document reader is unavailable. Restart Kynetic or repair the installation, then retry.' });
      return;
    }
    parentPort.postMessage({ error: request.type === 'embed'
      ? 'Local embedding model unavailable. Check your connection for the first model download, then retry indexing.'
      : 'Could not read this document. Use an unencrypted, text-based PDF, DOCX, TXT or Markdown file (up to 100 pages and 60,000 characters). Scanned PDFs need OCR first.' });
  }
});
