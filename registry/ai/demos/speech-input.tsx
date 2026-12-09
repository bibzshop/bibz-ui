import { useState } from "react";

import { SpeechInput } from "@/registry/ai/ui/speech-input";

export default function SpeechInputDemo() {
  const [text, setText] = useState("");
  return (
    <div className="flex w-full max-w-md items-center gap-3">
      <SpeechInput size="icon" onTranscriptionChange={(t) => setText((prev) => `${prev} ${t}`.trim())} />
      <p className="min-h-5 flex-1 text-muted-foreground text-sm">{text || "Press the mic and speak…"}</p>
    </div>
  );
}

export const props = [
  { name: "onTranscriptionChange", type: "(text: string) => void", description: "Each final chunk of text." },
  {
    name: "onAudioRecorded",
    type: "(audio: Blob) => Promise<string>",
    description: "Record and send the clip to your transcriber instead of the browser's.",
  },
  { name: "onLiveDictation", type: "LiveDictationStarter", description: "Stream words while the user talks." },
  { name: "lang", type: "string", default: '"en-US"' },
];
