import { AttachIcon, ArrowRightIcon, MagicWandIcon, PlusIcon } from "@/components/icons";

export function UploadPromptBox() {
  return (
    <div
      className="relative z-[1] flex w-full max-w-[768px] flex-col gap-4 rounded-[20px] border border-[var(--ink-200)] bg-white p-3"
      style={{
        boxShadow: "rgba(190, 210, 235, 0.45) 0px 0px 80px 0px",
        backdropFilter: "blur(50px)",
      }}
    >
      <button
        type="button"
        className="relative flex h-[263px] w-full flex-col items-center justify-center gap-3 rounded-[12px] bg-[rgb(248,250,251)]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(208,214,215,0.6), rgba(208,214,215,0.6) 6px, transparent 6px, transparent 12px)",
          backgroundSize: "1px 100%",
          backgroundPosition: "0 0",
          backgroundRepeat: "repeat-y",
          border: "1.5px dashed rgba(208, 214, 215, 0.8)",
        }}
      >
        <div className="relative mb-1 h-[96px] w-[72px]">
          <div
            className="absolute right-0 top-1 h-[92px] w-[66px] -rotate-6 rounded-lg"
            style={{
              backgroundColor: "rgb(226, 233, 236)",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          />
          <div
            className="absolute left-0 top-0 flex h-[92px] w-[66px] items-center justify-center rounded-lg"
            style={{
              backgroundColor: "rgb(232, 239, 242)",
              color: "rgb(159, 165, 167)",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <PlusIcon className="size-6" aria-hidden />
          </div>
        </div>
        <span className="text-[14px] font-normal text-[var(--ink-800)]">Import or drag your video</span>
      </button>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Attach"
            className="flex size-9 items-center justify-center rounded-full bg-[var(--ink-75)] text-[var(--ink-800)]"
            style={{ boxShadow: "rgb(208, 214, 215) 0px 0px 0px 0.5px inset" }}
          >
            <AttachIcon className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            className="flex h-9 items-center gap-1.5 rounded-full bg-[var(--ink-75)] pl-2.5 pr-3.5 text-[13px] font-medium tracking-[0.3px] text-[var(--ink-800)]"
            style={{ boxShadow: "rgb(208, 214, 215) 0px 0px 0px 0.5px inset" }}
          >
            <MagicWandIcon className="size-5" aria-hidden />
            <span>Add style</span>
          </button>
        </div>

        <button
          type="button"
          disabled
          className="flex h-10 items-center gap-2.5 rounded-lg bg-[var(--ink-75)] px-4 text-[13px] font-normal tracking-[0.3px] text-[var(--ink-300)]"
        >
          <span>Create my video</span>
          <ArrowRightIcon className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
