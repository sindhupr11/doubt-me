import React, { useState } from "react";
import PostAs, { usePostAs } from "@/components/postAs";
import { request } from "@/utils/client";

const time = (value) =>
  new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

function VoteButton({ item, label, onVote }) {
  if (item.mine) {
    return <span className="text-sm text-ink/75">{label}: {item.votes}</span>;
  }
  return (
    <button
      type="button"
      aria-pressed={item.voted}
      onClick={() => onVote(!item.voted)}
      className={`btn border text-sm ${
        item.voted ? "border-ink bg-chalk" : "border-ink/40 hover:bg-ink/10"
      }`}
    >
      {label}: {item.votes}
    </button>
  );
}

function DoubtCard({ doubt, nickname, onChange }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const postAs = usePostAs();

  const act = async (path, body) => {
    setBusy(true);
    setError("");
    try {
      await request(`/api/doubts/${doubt.id}/${path}`, body);
      await onChange();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submitAnswer = async (e) => {
    e.preventDefault();
    if (await act("answers", { text, name: postAs.value })) {
      setText("");
      postAs.reset();
    }
  };

  const count = doubt.answers.length;
  const solved = doubt.answers.some((answer) => answer.accepted);

  return (
    <article className="card p-4">
      <p className="whitespace-pre-wrap break-words text-lg">{doubt.text}</p>
      {doubt.image && (
        <a href={doubt.image} target="_blank" rel="noopener noreferrer" className="mt-3 block w-fit">
          <img src={doubt.image} alt="Attached to this doubt" className="max-h-72 rounded-sm" />
        </a>
      )}
      <p className="mt-2 text-sm text-ink/75">
        {doubt.mine
          ? `You asked this ${doubt.name ? `as ${doubt.name}` : "anonymously"} · `
          : doubt.name && `Asked by ${doubt.name} · `}
        {time(doubt.createdAt)}
        {solved && <strong className="text-[#23633f]"> · Solved</strong>}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <VoteButton item={doubt} label="Same doubt" onVote={(on) => act("vote", { on })} />
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="btn border border-ink/40 text-sm hover:bg-ink/10"
        >
          {open ? "Hide answers" : count ? `Answers: ${count}` : "Answer this"}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 font-semibold text-[#a63a24]">{error}</p>}

      {open && (
        <div className="mt-4 border-t border-ink/20">
          <ul className="divide-y divide-ink/15">
            {doubt.answers.map((answer) => (
              <li key={answer.id} className="py-3">
                <p className="text-sm">
                  <strong>{answer.mine ? `${answer.author} (you)` : answer.author}</strong>
                  {answer.accepted && (
                    <strong className="text-[#23633f]"> · Accepted by the asker</strong>
                  )}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words">{answer.text}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <VoteButton
                    item={answer}
                    label="Helpful"
                    onVote={(on) => act("vote", { on, answerId: answer.id })}
                  />
                  {doubt.mine && !answer.mine && (
                    <button
                      type="button"
                      onClick={() => act("accept", { answerId: answer.id, on: !answer.accepted })}
                      className="btn border border-ink/40 text-sm hover:bg-ink/10"
                    >
                      {answer.accepted ? "Unaccept" : "This solved it"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <form onSubmit={submitAnswer} className="space-y-3 pt-3">
            <textarea
              aria-label="Your answer"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Know this one? Explain it."
              className="field resize-y"
              maxLength={2000}
              rows={2}
            />
            <PostAs postAs={postAs} anonymousLabel={`Anonymous (${nickname})`} />
            <button
              type="submit"
              disabled={busy || !text.trim() || !postAs.ready}
              className="btn bg-ink text-paper hover:bg-black"
            >
              Post answer
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

export default DoubtCard;
