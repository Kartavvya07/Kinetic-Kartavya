"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { request, useWorkspace, type State } from "./ui";

type Session = State["adaptiveSessions"][number];

export function QuizSession({ session }: { session: Session }) {
  const router = useRouter();
  const { reload } = useWorkspace();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [retry, setRetry] = useState(0);
  const upgrade =
    !session.state.choiceQuiz &&
    !["completed", "stale", "generating"].includes(session.status);

  useEffect(() => {
    if (!upgrade) return;
    let active = true;
    void (async () => {
      try {
        const result = await request({
          op: "quiz.upgrade",
          sessionId: session.id,
        });
        if (!active) return;
        await reload();
        if (active) router.replace(`/quiz/${result.id}`);
      } catch (failure) {
        if (active)
          setError(
            failure instanceof Error
              ? failure.message
              : "Could not prepare the quiz.",
          );
      }
    })();
    return () => {
      active = false;
    };
  }, [session.id, upgrade, reload, router, retry]);

  if (session.status === "completed")
    return <QuizResults result={session.quizResult} />;
  if (session.status === "stale")
    return (
      <div className="quiz-session-status">
        <p role="status">The quiz source changed.</p>
        <Link href="/quiz">Back to Quiz</Link>
      </div>
    );
  if (
    session.state.choiceQuiz &&
    session.status === "active" &&
    session.questions.length
  )
    return <QuizPlayer session={session} />;

  const retryGeneration = async () => {
    setError("");
    if (upgrade) {
      setRetry((value) => value + 1);
      return;
    }
    setPending(true);
    try {
      await request({ op: "practice.next", sessionId: session.id });
      await reload();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not prepare the quiz.",
      );
    } finally {
      setPending(false);
    }
  };
  const failed =
    !!error ||
    (!upgrade && ["generation_failed", "cancelled"].includes(session.status));
  return (
    <div className="quiz-session-status">
      <p role={failed ? "alert" : "status"}>
        {error ||
          (failed
            ? session.state.error || "Quiz generation stopped."
            : "Preparing your quiz…")}
      </p>
      {failed && (
        <>
          <button
            type="button"
            disabled={pending}
            onClick={() => void retryGeneration()}
          >
            Try again
          </button>
          <Link href="/quiz">Back to Quiz</Link>
        </>
      )}
      {!failed && session.status === "generating" && (
        <button
          type="button"
          className="secondary"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            try {
              await request({ op: "practice.cancel", sessionId: session.id });
              await reload();
              router.push("/quiz");
            } catch (failure) {
              setError(
                failure instanceof Error
                  ? failure.message
                  : "Could not cancel the quiz.",
              );
            } finally {
              setPending(false);
            }
          }}
        >
          Cancel
        </button>
      )}
    </div>
  );
}

function QuizResults({ result }: { result: Session["quizResult"] }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const seconds = result?.elapsedSeconds;
  const time =
    seconds == null
      ? "Unavailable"
      : seconds < 60
        ? `${seconds}s`
        : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  const metrics = [
    {
      label: "Correct answers",
      value:
        result?.correct == null
          ? "Unavailable"
          : `${result.correct} / ${result.total}`,
    },
    { label: "Time taken", value: time },
    {
      label: "Accuracy",
      value: result?.accuracy == null ? "Unavailable" : `${result.accuracy}%`,
    },
    {
      label: "Estimated skill level",
      value:
        result?.skillLevel == null
          ? "Unavailable"
          : `${result.skillLevel} / 100`,
    },
  ];
  return (
    <section
      className="quiz-session-status quiz-results"
      aria-labelledby="quiz-results-title"
    >
      <h1 id="quiz-results-title" ref={heading} tabIndex={-1}>
        Quiz results
      </h1>
      <dl>
        {metrics.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Link className="button" href="/quiz">
        Back to Quiz
      </Link>
    </section>
  );
}

function QuizPlayer({ session }: { session: Session }) {
  const { reload } = useWorkspace();
  const [answers, setAnswers] = useState(
    session.state.quizProgress?.answers ?? {},
  );
  const [position, setPosition] = useState(
    session.state.quizProgress?.position ?? 0,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const question = session.questions[position];
  const last = position === session.questions.length - 1;
  useEffect(() => heading.current?.focus({ preventScroll: true }), [position]);

  async function advance(next: number, submit = false) {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await request({
        op: "quiz.progress",
        sessionId: session.id,
        position: next,
        answers,
        submit,
      });
      if (submit) await reload();
      else {
        setPosition(next);
        window.scrollTo({ top: 0 });
      }
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not save your answer.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="quiz-player"
      onSubmit={(event) => {
        event.preventDefault();
        if (answers[question.id] !== undefined)
          void advance(last ? position : position + 1, last);
      }}
    >
      <h1 id="quiz-question" ref={heading} tabIndex={-1}>
        {question.public.prompt}
      </h1>
      <fieldset
        className="quiz-options"
        aria-labelledby="quiz-question"
        disabled={pending}
      >
        {question.public.options?.map((option, index) => (
          <label className="quiz-option" key={option}>
            <input
              type="radio"
              name={question.id}
              checked={answers[question.id] === index}
              onChange={() =>
                setAnswers((current) => ({ ...current, [question.id]: index }))
              }
            />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <div className="quiz-player-nav">
        <button
          type="button"
          className="secondary"
          disabled={position === 0 || pending}
          onClick={() => void advance(position - 1)}
        >
          Previous
        </button>
        <button
          type="submit"
          disabled={answers[question.id] === undefined || pending}
        >
          {last ? "Submit" : "Next"}
        </button>
      </div>
    </form>
  );
}
