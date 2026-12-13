import { Icon } from "./Icon";

// กิจกรรมดูแลตนเอง — ขั้นตอนเป็นลำดับจริง จึงใช้รายการแบบมีหมายเลข
export default function ActivityCard({ activity, headingLevel = 3, tone = "mint" }) {
  const H = `h${headingLevel}`;
  return (
    <div className={`panel panel-${tone} activity`}>
      <H><Icon name="leaf" /> {activity.title}</H>
      <ol>
        {activity.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </div>
  );
}
