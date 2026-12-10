export default function ComingSoon({ title, step, text }: { title: string; step: number; text: string }) {
  return (
    <>
      <h1>{title}</h1>
      <div className="panel" style={{ marginTop: 14 }}>
        <b>Module prévu à l’étape {step} du développement</b>
        <p className="muted">{text}</p>
      </div>
    </>
  );
}
