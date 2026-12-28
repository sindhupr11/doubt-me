import React, { useEffect, useRef, useState } from "react";
import PostAs, { usePostAs } from "@/components/postAs";
import { request } from "@/utils/client";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const toBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(new Error("Could not read that image"));
    reader.readAsDataURL(file);
  });

function DoubtForm({ onDoubtSubmitted }) {
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef(null);
  const postAs = usePostAs();

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const removeImage = () => {
    setImageFile(null);
    fileInput.current.value = ""; // so the same file can be picked again
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Images must be under 4MB");
      e.target.value = "";
      return;
    }
    setError("");
    setImageFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    try {
      await request("/api/doubts", {
        text,
        name: postAs.value,
        image: imageFile && (await toBase64(imageFile)),
      });
      setText("");
      postAs.reset();
      removeImage();
      onDoubtSubmitted();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-3 p-4">
      <label htmlFor="doubt" className="block font-chalk text-2xl">
        What&apos;s your doubt?
      </label>
      <textarea
        id="doubt"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Someone else is probably wondering the same thing"
        className="field resize-y"
        maxLength={1000}
        rows={3}
      />
      {imagePreview && (
        <div className="flex items-end gap-3">
          <img src={imagePreview} alt="Your attachment" className="max-h-32 max-w-[70%] rounded-sm" />
          <button type="button" onClick={removeImage} className="btn underline">
            Remove
          </button>
        </div>
      )}
      <PostAs postAs={postAs} anonymousLabel="Anonymous" />
      {error && <p role="alert" className="font-semibold text-[#a63a24]">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isSubmitting || !text.trim() || !postAs.ready}
          className="btn bg-ink text-paper hover:bg-black"
        >
          {isSubmitting ? "Posting…" : postAs.named ? "Post with name" : "Post anonymously"}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          onChange={handleImageChange}
          className="peer sr-only"
          id="image-upload"
        />
        <label
          htmlFor="image-upload"
          className="btn cursor-pointer border border-ink/40 hover:bg-ink/10 peer-focus-visible:ring-2 peer-focus-visible:ring-ink"
        >
          {imageFile ? "Change image" : "Add image"}
        </label>
      </div>
    </form>
  );
}

export default DoubtForm;
