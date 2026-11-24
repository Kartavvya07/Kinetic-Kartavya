import test from "node:test";
import assert from "node:assert/strict";
import { JobListings, type JobSearchResult } from "../src/server/job-listings";
import { LearningService } from "../src/modules/service";
import { operations } from "../src/modules/contracts";
import type { Requirement } from "../src/modules/types";
import { fixture } from "./helpers";

const query = {
  op: "job.search",
  keywords: "",
  company: "",
  location: "",
  workplace: "any",
  page: 1,
} as const;
const stripeUrl = "https://careers.example.test/jobs/123";
const requirementLines = Array.from(
  { length: 42 },
  (_, i) => `<li>Requirement ${i + 1}</li>`,
).join("");

test("job search normalizes public boards, reports failures and filters with stable pagination", async () => {
  let stripeRequests = 0;
  const listings = new JobListings(async (target, init) => {
    const url = new URL(String(target));
    assert.equal(init?.redirect, "error");
    assert.ok(init?.signal);
    assert.equal(url.searchParams.has("q"), false);
    if (url.pathname.endsWith("/stripe/jobs")) {
      stripeRequests++;
      const record = {
        id: 123,
        title: "Backend Engineer",
        location: { name: "India - Remote" },
        absolute_url: stripeUrl,
        content:
          "&lt;script&gt;ignored&lt;/script&gt;&lt;p&gt;Build queue workers.&lt;/p&gt;&lt;p&gt;Use A &amp;amp; B.&lt;/p&gt;",
        updated_at: "2026-11-18",
      };
      return Response.json({
        jobs: [
          record,
          { ...record, id: 124, absolute_url: stripeUrl + "#duplicate" },
          { ...record, id: 125, absolute_url: "javascript:alert(1)" },
          {
            ...record,
            id: 126,
            absolute_url: "https://name:pass@example.test/job",
          },
          {
            ...record,
            id: 127,
            title: "Frontend Developer",
            content: "Review backend engineer and client work in JavaScript.",
            absolute_url: `${stripeUrl}4`,
          },
          ...Array.from({ length: 11 }, (_, i) => ({
            ...record,
            id: 200 + i,
            title: "Backend Analyst",
            location: { name: "New York" },
            absolute_url: `https://careers.example.test/jobs/${200 + i}`,
          })),
        ],
      });
    }
    if (url.pathname.endsWith("/notion"))
      return Response.json({
        jobs: [
          {
            id: "abc-1",
            title: "Engineer",
            isListed: true,
            workplaceType: "Hybrid",
            isRemote: false,
            jobUrl: "https://jobs.example.test/abc-1",
            location: "New York",
            secondaryLocations: [{ location: "Dublin" }],
            descriptionPlain: "Build services.",
          },
          {
            id: "abc-2",
            title: "Private posting",
            isListed: false,
            jobUrl: "https://jobs.example.test/abc-2",
          },
        ],
      });
    if (url.pathname.endsWith("/palantir"))
      return Response.json([
        {
          id: "fwd-1",
          text: "Deployment Engineer",
          categories: { location: "London" },
          workplaceType: "on-site",
          hostedUrl: "https://jobs.example.test/fwd-1",
          descriptionPlain: "Deploy software.",
          lists: [
            {
              text: "Qualifications",
              content: "<li>Experience with Kubernetes, Java and C++</li>",
            },
          ],
        },
      ]);
    return new Response(null, { status: 503 });
  });

  const [filtered, page1, page2] = await Promise.all([
    listings.search({
      ...query,
      keywords: "backend engineer",
      location: "INDIA",
      workplace: "remote",
    }),
    listings.search({ ...query, company: "stripe" }),
    listings.search({ ...query, company: "stripe", page: 2 }),
  ]);
  assert.equal(stripeRequests, 1);
  assert.equal(filtered.unavailable, 9);
  assert.deepEqual(
    filtered.listings.map((row) => row.title),
    ["Backend Engineer", "Frontend Developer"],
  );
  assert.equal(
    filtered.listings[0].description,
    "Build queue workers.\nUse A & B.",
  );
  assert.equal(page1.total, 13);
  assert.equal(page1.listings.length, 10);
  assert.equal(page2.listings.length, 3);
  assert.equal(
    new Set([...page1.listings, ...page2.listings].map((job) => job.id)).size,
    13,
  );
  assert.equal(
    (
      await listings.search({
        ...query,
        company: "notion",
        location: "Dublin",
        workplace: "hybrid",
      })
    ).total,
    1,
  );
  assert.equal(
    (await listings.search({ ...query, company: "notion" })).total,
    1,
  );
  const byRoleAndCompany = await listings.search({
    ...query,
    keywords: "Backend Stripe",
    location: "India",
  });
  assert.deepEqual(
    byRoleAndCompany.listings.map((row) => row.company),
    ["Stripe", "Stripe"],
  );
  for (const skill of ["java", "C++"]) {
    const filteredBySkill = await listings.search({ ...query, skill });
    assert.deepEqual(
      filteredBySkill.listings.map((row) => row.title),
      ["Deployment Engineer"],
    );
  }
  assert.equal(
    (await listings.search({ ...query, skill: "java", workplace: "remote" }))
      .total,
    0,
  );
  assert.equal(
    operations.safeParse({ ...query, skill: "x".repeat(101) }).success,
    false,
  );
  assert.equal(
    (
      await listings.search({
        ...query,
        company: "palantir",
        keywords: "kubernetes",
        workplace: "onsite",
      })
    ).total,
    1,
  );
  assert.equal(
    (await listings.search({ ...query, company: "unknown company" })).total,
    0,
  );
  await assert.rejects(
    () => listings.search({ ...query, company: "figma" }),
    /could not be reached/,
  );
});

test("saving a listing is version-checked, duplicate-safe and uses exact requirement spans", async () => {
  const f = fixture();
  try {
    const listings = new JobListings(async () =>
      Response.json({
        jobs: [
          {
            id: 123,
            title: "Backend Engineer",
            absolute_url: stripeUrl,
            content: `<ul>${requirementLines}</ul>`,
          },
        ],
      }),
    );
    const service = new LearningService(f.store, listings);
    const result = (await service.perform({
      ...query,
      company: "stripe",
    })) as JobSearchResult;
    const { id: listingId, revision } = result.listings[0];
    const action = operations.parse({ op: "job.import", listingId, revision });
    await assert.rejects(
      () =>
        service.perform({
          op: "job.import",
          listingId,
          revision: "0".repeat(64),
        }),
      /changed or closed/,
    );
    assert.equal(
      operations.safeParse({ ...action, url: "https://evil.example" }).success,
      false,
    );
    const [first, retry] = (await Promise.all([
      service.perform(action),
      service.perform(action),
    ])) as [{ id: string }, { id: string }];
    assert.deepEqual(first, retry);
    const saved = (await new LearningService(f.store).view()).jobs[0];
    assert.equal(saved.id, first.id);
    assert.equal(saved.title, "Backend Engineer · Stripe");
    assert.equal(saved.source_url, stripeUrl);
    assert.equal(saved.listing_id, listingId);
    assert.equal(saved.reviewed, 0);
    assert.equal(saved.description.split("\n").length, 42);
    const requirements = JSON.parse(saved.requirements) as Requirement[];
    assert.equal(requirements.length, 40);
    for (const requirement of requirements)
      assert.equal(
        saved.description.slice(requirement.start, requirement.end),
        requirement.text,
      );
    await assert.rejects(
      () =>
        service.perform({
          op: "job.add",
          title: "Manual",
          description: saved.description,
        }),
      /up to 40/,
    );
    assert.deepEqual(await new LearningService(f.store).perform(action), first);
    f.store.run("DELETE FROM jobs WHERE id=?", saved.id);
    assert.deepEqual(f.store.all("SELECT * FROM job_listing_sources"), []);
  } finally {
    f.close();
  }
});
