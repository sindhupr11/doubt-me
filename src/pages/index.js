import React, { useCallback, useEffect, useRef, useState } from "react";
import Head from "next/head";
import DoubtCard from "@/components/doubtCard";
import DoubtForm from "@/components/doubtForm";
import { request } from "@/utils/client";

const POLL_MS = 4000;

const VIEWS = {
  Newest: (doubts) => doubts,
  "Most shared": (doubts) => [...doubts].sort((a, b) => b.votes - a.votes),
  Unanswered: (doubts) => doubts.filter((doubt) => doubt.answers.length === 0),
};

function Home() {
  const [board, setBoard] = useState(null);
  const [offline, setOffline] = useState(false);
  const [view, setView] = useState("Newest");
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const data = await request("/api/doubts");
      if (ticket !== latest.current) return; // a newer refresh has started
      setBoard(data);
      setOffline(false);
    } catch {
      if (ticket === latest.current) setOffline(true);
    }
  }, []);

  useEffect(() => {
    let timer;
    let stopped = false;
    const poll = async () => {
      if (!document.hidden) await refresh();
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [refresh]);

  const doubts = board ? VIEWS[view](board.doubts) : [];

  return (
    <div className="min-h-screen bg-board">
      <Head>
        <title>Doubt Me</title>
        <meta name="description" content="Ask anonymously or with your name, and answer each other." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="text-paper">
          <h1 className="font-chalk text-5xl">Doubt Me</h1>
          <p className="mt-1">Ask anonymously or with your name. Answer someone else&apos;s if you can.</p>
        </header>

        <div className="space-y-5">
          <DoubtForm onDoubtSubmitted={refresh} />

          <div role="group" aria-label="Show doubts" className="flex flex-wrap gap-2">
            {Object.keys(VIEWS).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={view === name}
                onClick={() => setView(name)}
                className={`btn ${view === name ? "bg-chalk text-ink" : "text-paper hover:bg-white/10"}`}
              >
                {name}
              </button>
            ))}
          </div>

          {offline && (
            <p role="alert" className="text-chalk">
              Can&apos;t reach the board. Retrying every few seconds.
            </p>
          )}
          {!board && !offline && <p className="text-paper">Loading doubts…</p>}
          {board && doubts.length === 0 && (
            <p className="text-paper">
              {board.doubts.length === 0
                ? "No doubts yet. Yours can be the first."
                : "Every doubt has an answer."}
            </p>
          )}
          {doubts.map((doubt) => (
            <DoubtCard key={doubt.id} doubt={doubt} nickname={board.nickname} onChange={refresh} />
          ))}
        </div>
      </main>
    </div>
  );
}

export default Home;
