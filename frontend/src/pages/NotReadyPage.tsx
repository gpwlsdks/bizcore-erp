export default function NotReadyPage({ title }: { title: string }) {
  return (
    <section>
      <p className="muted">{title} 화면은 준비 중입니다.</p>
    </section>
  );
}
