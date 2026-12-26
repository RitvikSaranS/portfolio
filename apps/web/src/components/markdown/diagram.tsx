/** A diagram rendered on the server: one SVG per colour scheme, swapped by CSS. */
export function Diagram({
  code,
  light,
  dark,
  error,
}: {
  code: string;
  light?: string;
  dark?: string;
  error?: string;
}) {
  if (!light || !dark) return <DiagramError code={code} error={error} />;
  return (
    <figure className="diagram not-prose" role="img" aria-label="Diagram">
      <div className="diagram-light" dangerouslySetInnerHTML={{ __html: light }} />
      <div className="diagram-dark" dangerouslySetInnerHTML={{ __html: dark }} />
    </figure>
  );
}

/** Shows the diagram's code with the reason it couldn't be drawn. */
export function DiagramError({ code, error }: { code: string; error?: string }) {
  return (
    <figure className="diagram-error not-prose">
      <figcaption>Diagram could not be drawn{error ? `: ${error.split('\n')[0]}` : ''}</figcaption>
      <pre>
        <code>{code}</code>
      </pre>
    </figure>
  );
}
