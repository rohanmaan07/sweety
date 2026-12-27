export default function ErrorNotice({ message, onRetry }) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-4 text-plum-950" role="alert">
      <p className="font-bold">{message}</p>
      <button type="button" className="btn btn-plum" onClick={onRetry}>Try again</button>
    </div>
  );
}
