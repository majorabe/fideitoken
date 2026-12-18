export function AyudaCorta({ texto }: { texto: string }) {
  return (
    <button
      type="button"
      className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-800"
      title={texto}
      aria-label={texto}
    >
      ?
    </button>
  );
}
