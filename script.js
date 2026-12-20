// Бургер-меню на мобильных
const burger = document.getElementById("burger");
const nav = document.getElementById("nav");

burger.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  burger.setAttribute("aria-expanded", String(open));
});

// Закрываем меню при клике по ссылке
nav.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
  })
);

// Заявка отправляется на сервер, который пересылает её владельцу в личный Telegram.
const leadForm = document.getElementById("leadForm");
if (leadForm) {
  const submitButton = leadForm.querySelector('button[type="submit"]');
  const formNote = document.getElementById("formNote");
  leadForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitButton.disabled || !leadForm.reportValidity()) return;

    const data = {
      name: document.getElementById("leadName").value.trim(),
      contact: document.getElementById("leadContact").value.trim(),
      card: document.getElementById("leadCard").value.trim(),
      task: document.getElementById("leadTask").value.trim(),
      website: document.getElementById("leadWebsite")?.value || ""
    };
    submitButton.disabled = true;
    submitButton.textContent = "Отправляем...";
    formNote.textContent = "Отправляем заявку...";
    formNote.dataset.state = "";
    try {
      const response = await fetch("https://repustar-leads.coolfreezezzz.workers.dev/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Delivery failed");
      leadForm.reset();
      formNote.textContent = "Заявка отправлена! Мы сами напишем вам по указанному контакту.";
      formNote.dataset.state = "success";
    } catch {
      formNote.textContent = "Не удалось отправить заявку. Попробуйте ещё раз или напишите на repustar@yandex.com.";
      formNote.dataset.state = "error";
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Отправить заявку";
    }
  });
}

// Цены по достигнутому порогу объёма, без подарочных отзывов.
function reviewUnitPrice(n) {
  for (const [min, price] of [[1000,550],[500,600],[300,650],[200,700],[100,750],[50,800]]) {
    if (n >= min) return price;
  }
  return 850;
}
// Калькулятор отзывов
const cnt = document.getElementById("cnt");
const cntVal = document.getElementById("cntVal");
const totalVal = document.getElementById("totalVal");
const giftVal = document.getElementById("giftVal");

if (cnt && cntVal && totalVal) {
  const update = () => {
    const n = Number(cnt.value);
    const unit = reviewUnitPrice(n);
    cntVal.textContent = n;
    totalVal.textContent = (n * unit).toLocaleString("ru-RU") + " ₽";
    const unitVal = document.getElementById("unitVal");
    if (unitVal) unitVal.textContent = "по " + unit + " ₽ за отзыв";
    if (giftVal) giftVal.textContent = unit < 850
      ? "экономия " + (n * (850 - unit)).toLocaleString("ru-RU") + " ₽ относительно цены 850 ₽/шт"
      : "Экономия за объём: от 50 отзывов";
  };
  cnt.addEventListener("input", update);
  update();
}

// Выбранный пакет или пробный отзыв попадает в существующее поле заявки.
function prepareReviewOrder(text) {
  const field = document.getElementById("leadTask");
  if (!field) return;
  const previous = field.value.split("\n").filter(line => !line.startsWith("Заказ: ")).join("\n").trim();
  field.value = ("Заказ: " + text + (previous ? "\n" + previous : "")).slice(0,1000);
}
document.querySelectorAll("[data-package-count]").forEach(link => {
  link.addEventListener("click", () => {
    const n = Number(link.dataset.packageCount);
    const total = link.dataset.packageTotal ? Number(link.dataset.packageTotal) : n * reviewUnitPrice(n);
    const unit = n > 0 ? Math.round(total / n) : reviewUnitPrice(n);
    cnt.value = n;
    cnt.dispatchEvent(new Event("input", {bubbles:true}));
    if (link.dataset.packageTotal) {
      totalVal.textContent = total.toLocaleString("ru-RU") + " ₽";
      const unitVal = document.getElementById("unitVal");
      if (unitVal) unitVal.textContent = "по " + unit + " ₽ за отзыв";
      if (giftVal) giftVal.textContent = unit < 850
        ? "экономия " + (n * (850 - unit)).toLocaleString("ru-RU") + " ₽ относительно цены 850 ₽/шт"
        : "";
    }
    prepareReviewOrder("пакет «" + link.dataset.packageName + "», " + n + " отзывов, " + unit + " ₽/шт, итого " + total.toLocaleString("ru-RU") + " ₽.");
  });
});
document.querySelectorAll("[data-trial]").forEach(link => link.addEventListener("click", () => prepareReviewOrder("1 отзыв бесплатно и бесплатный разбор карточки. Новый клиент, без обязательств; условия согласуем по карточке.")));
document.querySelectorAll("[data-order-calculator]").forEach(link => link.addEventListener("click", () => {
  const n = Number(cnt.value);
  prepareReviewOrder(n + " отзывов, " + reviewUnitPrice(n) + " ₽/шт, итого " + (n * reviewUnitPrice(n)).toLocaleString("ru-RU") + " ₽.");
}));

// Калькулятор оценок перед пакетами (два слайдера работают независимо)
(() => {
  const root = document.getElementById("packagesCalc");
  if (!root) return;
  const range = root.querySelector("#packCalcRange");
  const countEl = root.querySelector("#packCalcCount");
  const unitEl = root.querySelector("#packCalcUnit");
  const totalEl = root.querySelector("#packCalcTotal");
  const priceEl = root.querySelector("#packCalcUnitPrice");
  const order = root.querySelector("#packCalcOrder");
  const nouns = { one:"отзыв", few:"отзыва", many:"отзывов", other:"отзыва" };
  const plural = new Intl.PluralRules("ru");
  const render = () => {
    const n = Number(range.value);
    const unit = reviewUnitPrice(n);
    countEl.textContent = n.toLocaleString("ru-RU");
    unitEl.textContent = nouns[plural.select(n)];
    totalEl.textContent = (n * unit).toLocaleString("ru-RU") + " ₽";
    priceEl.textContent = "по " + unit.toLocaleString("ru-RU") + " ₽ за отзыв";
  };
  range.addEventListener("input", render);
  render();
  order.addEventListener("click", () => {
    const n = Number(range.value);
    const unit = reviewUnitPrice(n);
    prepareReviewOrder(n.toLocaleString("ru-RU") + " отзывов, " + unit + " ₽/шт, итого " + (n * unit).toLocaleString("ru-RU") + " ₽.");
  });
})();
