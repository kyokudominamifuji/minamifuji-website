// Dice Ski（だいすき）有料版の鍵を入れる画面。キーは端末に残さない（サイトが合鍵をCookieで渡す）。
const form = document.getElementById("unlock-form");
const msg = document.getElementById("unlock-msg");
const say = (en, ja) => { msg.textContent = en + " / " + ja; };
const REASONS = {
  bad_format: ["That doesn't look like a license key. Copy it again from your receipt email.", "ライセンスキーの形ではありません。領収書メールからもう一度コピーしてください。"],
  not_found: ["We couldn't find that key. Check for a missing character.", "そのキーが見つかりません。文字の抜けがないか確かめてください。"],
  refunded: ["This key was refunded, so it no longer unlocks Dice Ski.", "このキーは返金済みのため、使えません。"],
  too_many_devices: ["This key is already in use on its maximum number of devices.", "このキーは使える台数の上限に達しています。"],
  not_ready: ["Unlocking isn't open yet. Please try again later.", "まだ鍵を受け付けていません。時間をおいてお試しください。"],
  gumroad_unreachable: ["We couldn't reach Gumroad. Please try again in a minute.", "Gumroadにつながりませんでした。少しおいてお試しください。"],
};
form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const key = form.key.value.trim();
  say("Checking…", "確かめています…");
  try {
    const res = await fetch("/dice-ski/api/unlock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key }), credentials: "same-origin" });
    const data = await res.json();
    if (data.ok) {
      form.key.value = "";
      say("Unlocked. Every phrase is open on this device.", "開きました。この端末で全部の文が使えます。");
      setTimeout(() => { location.href = "/dice-ski/"; }, 1500);
      return;
    }
    say(...(REASONS[data.reason] || REASONS.gumroad_unreachable));
  } catch {
    say(...REASONS.gumroad_unreachable);
  }
});
