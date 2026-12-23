import type { Dictionary } from "@/lib/i18n/dictionaries";
import s from "./step-demos.module.css";

type Demo = Dictionary["home"]["stepDemo"];

/**
 * The small moving scenes of "how to prepare your link" (home page): HTML and CSS only, no video and no script.
 * Without motion (reduced motion, off screen, no JavaScript) each one shows its last picture. Decorative: the text
 * beside it says the same.
 */
export function StepDemo({ step, t }: { step: number; t: Demo }) {
  return (
    <div aria-hidden className={s.stage}>
      {step === 0 ? <Choose /> : step === 1 ? <Fill t={t} /> : step === 2 ? <Message t={t} /> : <Replies t={t} />}
    </div>
  );
}

const pic = (code: string) => `/thumbs/small/${code}.webp`;
const Tick = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4">
    <path d="M5 12l5 5L20 7" />
  </svg>
);

function Thumb({ code, className }: { code: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- 264x352 static picture
  return <img src={pic(code)} alt="" loading="lazy" decoding="async" className={className} />;
}

function Choose() {
  return (
    <div className={s.choose}>
      {["SG14", "SG38", "SG36"].map((code) => (
        <span key={code} className={s.option}>
          <Thumb code={code} />
        </span>
      ))}
      <span className={s.ring}>
        <span className={s.tick}>
          <Tick />
        </span>
      </span>
      <span className={s.finger} />
    </div>
  );
}

function Fill({ t }: { t: Demo }) {
  return (
    <div className={s.form}>
      <span className={s.label}>{t.names}</span>
      <span className={s.input}>
        <span className={s.type1}>{t.couple}</span>
      </span>
      <span className={s.label}>{t.date}</span>
      <span className={s.row}>
        <span className={s.input}>
          <span className={s.type2}>{t.day}</span>
        </span>
        <span className={s.photo}>
          <Thumb code="SG4" />
        </span>
      </span>
      <span className={s.publish}>
        <span className={s.button}>{t.publish}</span>
        <span className={s.link}>
          <Tick />
          <bdi dir="ltr">babna.tn/amira-youssef-98c</bdi>
        </span>
      </span>
    </div>
  );
}

function Message({ t }: { t: Demo }) {
  return (
    <div className={s.chat}>
      <span className={s.contact}>
        <span className={s.avatar}>{t.guestInitial}</span>
        {t.guest}
      </span>
      <span className={s.sent}>
        <Thumb code="SG38" className={s.card} />
        <span>
          <b>{t.couple}</b>
          <bdi dir="ltr">babna.tn/amira-youssef-98c</bdi>
        </span>
      </span>
      <span className={s.reply}>{t.reply}</span>
    </div>
  );
}

function Replies({ t }: { t: Demo }) {
  return (
    <div className={s.replies}>
      <span className={s.counts}>
        <span>
          <b className={s.count}>
            {/* the number climbs as the answers arrive */}
            <i>0</i>
            <i>2</i>
            <i>6</i>
          </b>
          {t.coming}
        </span>
        <span>
          <b>1</b>
          {t.notComing}
        </span>
      </span>
      {t.replies.map((r) => (
        <span key={r.name} className={s.answer} data-no={r.yes ? undefined : ""}>
          <i />
          {r.name}
          <em>{r.text}</em>
        </span>
      ))}
    </div>
  );
}
