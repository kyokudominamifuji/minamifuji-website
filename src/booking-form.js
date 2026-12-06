// 出演・講演のご相談フォーム（Googleフォーム「旭堂南不二 出演・講演のご相談 / Booking inquiry」）。
// 2026-12-06 オーナー決定：出演の相談はこのフォームへ。メールは「その他のお問い合わせ」用に残す。
// URLを変えるときはここだけ直せばよい。
export const BOOKING_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSdbfDrb9JzedK-Qc3TbMeCFIGPUJlzlBMU4sREoVFGiKB6IWg/viewform";

// <a> に付ける属性（新しいタブで開く）
export const BOOKING_FORM_ATTRS = ` href="${BOOKING_FORM_URL}" target="_blank" rel="noopener"`;

// 「このプランで相談する」用：フォームの「ご相談の内容」（entry.437209527）を選択済みで開くURL
// plan はフォームの選択肢と同じ文字（古典講談／英語字幕講談／学校・大学向け講談／企業研修・講演／オーダーメイド創作講談）
export const BOOKING_PLAN_ENTRY = "entry.437209527";
export const bookingFormPlanAttrs = plan =>
  ` href="${BOOKING_FORM_URL}?usp=pp_url&amp;${BOOKING_PLAN_ENTRY}=${encodeURIComponent(plan)}" target="_blank" rel="noopener"`;
