import type { Dictionary } from "@/lib/i18n/dictionaries";
import s from "./step-demos.module.css";

/**
 * Texts of the demos. Labels and buttons are the site's own strings (editor, orders, replies), so the scenes always say
 * what the customer will really see; only the sample names and messages belong to the home page.
 */
export interface StepDemoTexts {
  sample: Dictionary["home"]["stepDemo"];
  template: string;
  palettes: { light: string; accent: string }[];
  tabs: Dictionary["editor"]["steps"];
  partnerA: string;
  partnerB: string;
  save: string;
  price: string;
  order: { transfer: string; toPay: string; paid: string; proof: string; confirmed: string };
  replies: { people: string };
}

/**
 * The small moving scenes of the five steps to a Babna link (home page), one per real step: choose, fill in, order and
 * pay, share, follow the replies. HTML and CSS only, no video and no script. Without motion (reduced motion, off screen,
 * no JavaScript) each one shows its last picture. Decorative: the text beside it says the same.
 */
export function StepDemo({ step, t }: { step: number; t: StepDemoTexts }) {
  const Scene = [Choose, Fill, Order, Message, Replies][step];
  return (
    <div aria-hidden className={s.stage}>
      <Scene t={t} />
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

function Choose({ t }: { t: StepDemoTexts }) {
  return (
    <div className={s.catalogue}>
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
      <span className={s.chosen}>
        {t.template}
        {t.palettes.map((p, i) => (
          <i key={i} style={{ background: `linear-gradient(135deg, ${p.light}, ${p.accent})` }} />
        ))}
      </span>
    </div>
  );
}

function Fill({ t }: { t: StepDemoTexts }) {
  return (
    <div className={s.form}>
      <span className={s.tabs}>
        <b>{t.tabs.details}</b>
        <span>{t.tabs.ceremonies}</span>
        <span>{t.tabs.design}</span>
      </span>
      <span className={s.label}>{t.partnerA}</span>
      <span className={s.input}>
        <span className={s.type1}>{t.sample.bride}</span>
      </span>
      <span className={s.label}>{t.partnerB}</span>
      <span className={s.input}>
        <span className={s.type2}>{t.sample.groom}</span>
      </span>
      <span className={s.button}>{t.save}</span>
    </div>
  );
}

function Order({ t }: { t: StepDemoTexts }) {
  return (
    <div className={s.order}>
      <span className={s.bill}>
        <span>
          <b>{t.price}</b>
          {t.order.transfer}
        </span>
        <span className={s.status}>
          <em className={s.toPay}>{t.order.toPay}</em>
          <em className={s.paid}>{t.order.paid}</em>
        </span>
      </span>
      <span className={s.proof}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6" />
        </svg>
        {t.order.proof}
      </span>
      <span className={s.confirmed}>
        <b>Babna</b>
        {t.order.confirmed}
      </span>
    </div>
  );
}

function Message({ t: { sample: t } }: { t: StepDemoTexts }) {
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

function Replies({ t }: { t: StepDemoTexts }) {
  return (
    <div className={s.replies}>
      <span className={s.counts}>
        <span>
          {t.replies.people}
          <b className={s.count}>
            {/* the number climbs as the answers arrive */}
            <i>0</i>
            <i>2</i>
            <i>6</i>
          </b>
        </span>
      </span>
      {t.sample.replies.map((r) => (
        <span key={r.name} className={s.answer} data-no={r.yes ? undefined : ""}>
          <i />
          {r.name}
          <em>{r.text}</em>
        </span>
      ))}
    </div>
  );
}
