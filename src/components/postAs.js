import React, { useId, useState } from "react";

const STORAGE_KEY = "doubt-name";

// Tracks who a post goes out as. Always starts, and resets to, anonymous.
export function usePostAs() {
  const [named, setNamed] = useState(false);
  const [name, setName] = useState("");

  return {
    named,
    name,
    ready: !named || Boolean(name.trim()),
    value: named ? name : undefined, // what the API expects as `name`
    choose(next) {
      setNamed(next);
      if (next && !name) setName(localStorage.getItem(STORAGE_KEY) || "");
    },
    rename(next) {
      setName(next);
      localStorage.setItem(STORAGE_KEY, next);
    },
    reset: () => setNamed(false),
  };
}

function PostAs({ postAs, anonymousLabel }) {
  const group = useId();
  const option = (label, value) => (
    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2">
      <input
        type="radio"
        name={group}
        checked={postAs.named === value}
        onChange={() => postAs.choose(value)}
        className="h-4 w-4 accent-ink"
      />
      {label}
    </label>
  );

  return (
    <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-1">
      <legend className="sr-only">Post as</legend>
      {option(anonymousLabel, false)}
      {option("With a name", true)}
      {postAs.named && (
        <input
          type="text"
          aria-label="Name to show"
          placeholder="Name to show"
          value={postAs.name}
          onChange={(e) => postAs.rename(e.target.value)}
          maxLength={30}
          autoComplete="nickname"
          className="field min-h-[40px] sm:w-56"
        />
      )}
    </fieldset>
  );
}

export default PostAs;
