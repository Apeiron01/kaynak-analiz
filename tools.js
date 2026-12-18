(() => {
  const initQuickWhatsappIcon = () => {
    if (!document.body || document.querySelector("[data-lumina-whatsapp-widget]")) {
      return;
    }

    const defaultWhatsappNumber = "905376431123";
    const whatsappNumber = String(window.LUMINA_WHATSAPP_NUMBER || defaultWhatsappNumber).replace(/\D/g, "");
    const messageText = encodeURIComponent(
      ["Merhaba Lumina ekibi,", "Bilgi almak istiyorum.", `Sayfa: ${window.location.href}`].join("\n")
    );

    const href = whatsappNumber
      ? `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${messageText}`
      : `https://api.whatsapp.com/send?text=${messageText}`;

    const link = document.createElement("a");
    link.className = "lumina-wa-quick";
    link.dataset.luminaWhatsappWidget = "true";
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", "WhatsApp ile iletisime gec");
    link.innerHTML = `<img src="assets/icons/whatsapp.svg" alt="" width="34" height="34" loading="eager" decoding="async" />`;

    document.body.appendChild(link);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initQuickWhatsappIcon, { once: true });
  } else {
    initQuickWhatsappIcon();
  }
})();

(() => {
const isEnglish = document.documentElement.lang === "en";
const translate = (tr, en) => isEnglish ? en : tr;
const formatTry = (value) =>
  new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const formatNumber = (value, digits = 1) =>
  new Intl.NumberFormat(isEnglish ? "en" : "tr-TR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);

const getNumericValue = (id) => Number(document.getElementById(id)?.value || 0);
const getValue = (id) => document.getElementById(id)?.value || "";

const shorteners = new Set([
  "bit.ly",
  "t.co",
  "tinyurl.com",
  "ow.ly",
  "buff.ly",
  "cutt.ly",
  "is.gd",
  "rebrand.ly",
  "shorturl.at",
]);

const isIpAddress = (hostname) => /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname);
const containsSuspiciousChars = (hostname) => /[^a-zA-Z0-9.-]/.test(hostname);
const loadingLogoPath = "assets/images/brand-mark.svg";
const formsubmitEndpointConfig = window.LUMINA_FORMSUBMIT_ENDPOINTS || {};
const defaultToolLeadEndpoint = "https://formsubmit.co/iletisim@luminadigitale.com";
const toolLeadUnlockStorageKey = "lumina_tool_lead_unlock_v1";
const toolResultRenderCache = new WeakMap();

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getToolLeadUnlockState = () => {
  try {
    const rawState = window.sessionStorage.getItem(toolLeadUnlockStorageKey);
    if (!rawState) {
      return {};
    }

    const parsed = JSON.parse(rawState);
    if (!parsed || typeof parsed !== "object") {
      return {};
    }

    return parsed;
  } catch (_error) {
    return {};
  }
};

let toolLeadUnlockState = getToolLeadUnlockState();

const persistToolLeadUnlockState = () => {
  try {
    window.sessionStorage.setItem(toolLeadUnlockStorageKey, JSON.stringify(toolLeadUnlockState));
  } catch (_error) {
    // Intentionally no-op for private mode or disabled storage.
  }
};

const getToolId = (container) => {
  if (!container) {
    return window.location.pathname || "tool-result";
  }

  return container.id || window.location.pathname || "tool-result";
};

const hasToolLeadAccess = (toolId) => {
  return Boolean(toolLeadUnlockState[toolId]);
};

const unlockToolLead = (toolId) => {
  toolLeadUnlockState = {
    ...toolLeadUnlockState,
    [toolId]: true,
  };

  persistToolLeadUnlockState();
};

const resolveEndpointByKeys = (keys = []) => {
  for (const key of keys) {
    const value = formsubmitEndpointConfig[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return defaultToolLeadEndpoint;
};

const resolveToolLeadEndpoint = () => {
  return resolveEndpointByKeys(["araclar", "tools", "toolLead"]);
};

const resolveEtsyAnalysisEndpoint = () => {
  return resolveEndpointByKeys(["etsy_analiz", "araclar", "tools", "toolLead"]);
};

const resolveFormsubmitAjaxEndpoint = (endpoint) => {
  if (/formsubmit\.co\/ajax\//i.test(endpoint)) {
    return endpoint;
  }

  if (/formsubmit\.co\//i.test(endpoint)) {
    return endpoint.replace(/formsubmit\.co\//i, "formsubmit.co/ajax/");
  }

  return endpoint;
};

const submitToolLead = async ({ email, phone, toolId, summaryLabel, summaryValue }) => {
  const endpoint = resolveToolLeadEndpoint();

  if (/formsubmit\.co/i.test(endpoint)) {
    const formData = new FormData();
    formData.append("eposta", email);
    formData.append("telefon", phone || "Belirtilmedi");
    formData.append("arac", toolId);
    formData.append("ozet_etiketi", summaryLabel);
    formData.append("ozet_degeri", summaryValue);
    formData.append("sayfa", window.location.href);
    formData.append("_subject", `Lumina Lab | Ücretsiz Araç Sonuç Talebi (${toolId})`);
    formData.append("_template", "table");
    formData.append("_captcha", "true");
    formData.append("_honey", "");

    const response = await fetch(resolveFormsubmitAjaxEndpoint(endpoint), {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Lead form submission failed.");
    }

    const rawBody = await response.text();
    if (!rawBody) {
      return;
    }

    let payload = {};
    try {
      payload = JSON.parse(rawBody);
    } catch (_error) {
      payload = {};
    }

    if (payload.success === false || payload.success === "false") {
      throw new Error("Lead form submission rejected.");
    }

    return;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      email,
      phone,
      toolId,
      summaryLabel,
      summaryValue,
      page: window.location.href,
      source: "lumina-lab-tool",
    }),
  });

  if (!response.ok) {
    throw new Error("Lead form submission failed.");
  }
};

const renderToolLoading = (container, loadingText) => {
  if (!container) {
    return;
  }

  container.classList.remove("hidden");
  container.innerHTML = `
    <div class="tool-loading-card" aria-live="polite">
      <div class="tool-loading-mark">
        <img src="${loadingLogoPath}" alt="Lumina logo" width="64" height="64" />
      </div>
      <strong>${loadingText}</strong>
      <p>Arka planda sinyaller taranıyor, sonuç katmanı hazırlanıyor.</p>
      <div class="tool-loading-dots" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  `;
};

const parseWebAddress = (value) => {
  const address = value.trim();
  if (!address || /\s|\\/.test(address) || (/^[a-z][a-z\d+.-]*:\/\//i.test(address) && !/^https?:\/\//i.test(address))) {
    return null;
  }

  try {
    const url = new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`);
    const validHost = url.hostname.includes(".") && !url.hostname.startsWith(".") && !url.hostname.includes("..");
    return validHost && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
};

const showToolError = (form, result, message, field) => {
  result.classList.add("hidden");
  result.replaceChildren();
  toolResultRenderCache.delete(result);
  const error = form.querySelector(".tool-form-error");
  const anchor = field || form.querySelector('button[type="submit"]');
  anchor.insertAdjacentElement(field ? "afterend" : "beforebegin", error);
  error.textContent = message;
  if (field) {
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-errormessage", `${form.id}-error`);
    field.focus();
  }
};

const validateToolForm = (form, result) => {
  const error = form.querySelector(".tool-form-error");
  const fields = [...form.querySelectorAll("input:not([type=hidden]), select")];
  for (const field of fields) {
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-errormessage");
  }
  error.textContent = "";

  const invalid = fields.find((field) => !field.validity.valid ||
    (field.required && !field.value.trim()) ||
    (field.hasAttribute("data-web-address") && field.value && !parseWebAddress(field.value)));
  if (!invalid) {
    return true;
  }

  const label = invalid.labels[0]?.textContent.trim() || invalid.name;
  let message = isEnglish ? `Enter a valid value for “${label}”.` : `“${label}” alanına geçerli bir değer girin.`;
  if (invalid.required && !invalid.value.trim() && !invalid.validity.badInput) {
    message = isEnglish ? `Complete the “${label}” field.` : `“${label}” alanını doldurun.`;
  } else if (invalid.hasAttribute("data-web-address")) {
    message = isEnglish ? "Enter a website address such as example.com." : "ornek.com gibi geçerli bir site adresi girin.";
  } else if (invalid.validity.rangeUnderflow) {
    message = isEnglish ? `Enter ${invalid.min} or more for “${label}”.` : `“${label}” alanına ${invalid.min} veya daha büyük bir değer girin.`;
  } else if (invalid.validity.rangeOverflow) {
    message = isEnglish ? `Enter ${invalid.max} or less for “${label}”.` : `“${label}” alanına ${invalid.max} veya daha küçük bir değer girin.`;
  }

  showToolError(form, result, message, invalid);
  return false;
};

const attachToolAction = (buttonId, resultId, handler) => {
  const form = document.getElementById(buttonId)?.form;
  const result = document.getElementById(resultId);
  if (!form || !result) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateToolForm(form, result)) {
      return;
    }

    try {
      handler(result, (message, fieldId) => showToolError(form, result, message, document.getElementById(fieldId)));
      if (!result.classList.contains("hidden")) {
        result.focus();
      }
    } catch (error) {
      console.error(error);
      showToolError(form, result, isEnglish ? "The result could not be calculated. Please try again." : "Sonuç hesaplanamadı. Lütfen tekrar deneyin.");
    }
  });
};

const calculatorAppCta = {
  extraCtaText: translate(
    "Daha fazla hesaplama aracına mı ihtiyacınız var? Marjory uygulamasını indirerek ek hesaplara hızlı ulaşabilirsiniz.",
    "Download Marjory for more e-commerce calculators."
  ),
  extraCtaHref: "https://play.google.com/store/apps/details?id=com.marjory.app",
  extraCtaButtonText: translate("Uygulamayı indir", "Download the app"),
};

const calculatorResultIds = new Set([
  "roasResult",
  "discountResult",
  "percentageResult",
  "vatResult",
  "marginResult",
  "commissionResult",
]);

const normalizeSecondaryTitle = (title = "") => {
  const normalized = title.trim().toLowerCase();

  if (!normalized || normalized.includes("blur") || normalized.includes("kilitli")) {
    return "Değerlendirme Notları";
  }

  return title;
};

const getSafeToolFieldId = (toolId) => toolId.replace(/[^a-z0-9_-]/gi, "-");

const createToolLeadFormMarkup = (toolId) => {
  const safeToolId = escapeHtml(toolId);
  const fieldIdBase = getSafeToolFieldId(toolId);

  return `
    <div class="tool-lead-gate" data-tool-lead-gate>
      <p class="tool-result-gate-note">Detaylı sonucu açmak için e-posta zorunlu, telefon opsiyonel.</p>
      <form class="tool-lead-form" data-tool-lead-form>
        <input type="hidden" name="toolId" value="${safeToolId}" />
        <div class="tool-lead-grid">
          <label for="toolLeadEmail-${fieldIdBase}">E-posta</label>
          <input id="toolLeadEmail-${fieldIdBase}" type="email" name="eposta" placeholder="ornek@eposta.com" required />
          <label for="toolLeadPhone-${fieldIdBase}">Telefon (Opsiyonel)</label>
          <input id="toolLeadPhone-${fieldIdBase}" type="tel" name="telefon" placeholder="05xx xxx xx xx" inputmode="tel" />
          <label class="tool-lead-honey" for="toolLeadWebsite-${fieldIdBase}">Website</label>
          <input class="tool-lead-honey" id="toolLeadWebsite-${fieldIdBase}" type="text" name="_honey" tabindex="-1" autocomplete="off" />
        </div>
        <button class="btn btn-primary" type="submit">Detaylı Sonucu Aç</button>
        <p class="tool-lead-status" data-tool-lead-status aria-live="polite"></p>
      </form>
    </div>
  `;
};

const bindToolLeadForm = ({ container, toolId, summaryLabel, summaryValue }) => {
  const leadForm = container.querySelector("[data-tool-lead-form]");
  if (!leadForm) {
    return;
  }

  const emailInput = leadForm.querySelector('input[name="eposta"]');
  const phoneInput = leadForm.querySelector('input[name="telefon"]');
  const honeyInput = leadForm.querySelector('input[name="_honey"]');
  const statusNode = leadForm.querySelector("[data-tool-lead-status]");
  const submitButton = leadForm.querySelector('button[type="submit"]');

  leadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (leadForm.dataset.submitting === "true") {
      return;
    }

    const emailValue = emailInput?.value?.trim() || "";
    const phoneValue = phoneInput?.value?.trim() || "";
    const honeyValue = honeyInput?.value?.trim() || "";

    if (!emailValue) {
      statusNode.textContent = "Lütfen geçerli bir e-posta girin.";
      statusNode.classList.remove("is-success");
      statusNode.classList.add("is-error");
      emailInput?.focus();
      return;
    }

    if (phoneValue && !/^[0-9+\s().-]{7,20}$/.test(phoneValue)) {
      statusNode.textContent = "Telefon alanını boş bırakabilir veya geçerli bir formatta girebilirsiniz.";
      statusNode.classList.remove("is-success");
      statusNode.classList.add("is-error");
      phoneInput?.focus();
      return;
    }

    if (honeyValue) {
      return;
    }

    leadForm.dataset.submitting = "true";
    submitButton?.setAttribute("disabled", "disabled");
    submitButton?.setAttribute("aria-busy", "true");
    statusNode.textContent = "Veri güvenli bağlantı ile aktarılıyor...";
    statusNode.classList.remove("is-error");
    statusNode.classList.remove("is-success");

    let isSuccess = false;

    try {
      await submitToolLead({
        email: emailValue,
        phone: phoneValue,
        toolId,
        summaryLabel,
        summaryValue,
      });

      isSuccess = true;
      unlockToolLead(toolId);
    } catch (_error) {
      statusNode.textContent = "Gönderim sırasında bir sorun oluştu. Lütfen tekrar deneyin.";
      statusNode.classList.remove("is-success");
      statusNode.classList.add("is-error");
    } finally {
      leadForm.dataset.submitting = "false";

      if (!isSuccess) {
        submitButton?.removeAttribute("disabled");
        submitButton?.removeAttribute("aria-busy");
      }
    }

    if (!isSuccess) {
      return;
    }

    statusNode.textContent = "Başarılı. Detaylı sonuç açılıyor...";
    statusNode.classList.remove("is-error");
    statusNode.classList.add("is-success");

    const lastRenderState = toolResultRenderCache.get(container);
    if (lastRenderState) {
      renderToolResult(lastRenderState);
    }
  });
};

const renderToolResult = ({
  container,
  summaryLabel,
  summaryValue,
  summaryClass,
  intro,
  metrics = [],
  visibleTitle,
  visibleItems = [],
  lockedTitle,
  lockedItems = [],
  publicDetails = false,
  ctaLabel,
  ctaText,
  ctaHref,
  extraCtaText = "",
  extraCtaHref = "",
  extraCtaButtonText = "Uygulamayı İndir",
}) => {
  if (!container) {
    return;
  }

  const toolId = getToolId(container);
  toolResultRenderCache.set(container, {
    container,
    summaryLabel,
    summaryValue,
    summaryClass,
    intro,
    metrics,
    visibleTitle,
    visibleItems,
    lockedTitle,
    lockedItems,
    publicDetails,
    ctaLabel,
    ctaText,
    ctaHref,
    extraCtaText,
    extraCtaHref,
    extraCtaButtonText,
  });

  const safeVisibleItems = visibleItems.length ? visibleItems : [translate("Ek bulgu yok.", "No additional observations.")];
  const showCalculatorAppCta = calculatorResultIds.has(container.id);
  const resolvedExtraCtaHref = extraCtaHref || (showCalculatorAppCta ? calculatorAppCta.extraCtaHref : "");
  const resolvedExtraCtaText = extraCtaText || (showCalculatorAppCta ? calculatorAppCta.extraCtaText : "");
  const resolvedExtraCtaButtonText = extraCtaButtonText || calculatorAppCta.extraCtaButtonText;
  const normalizedLockedTitle = normalizeSecondaryTitle(lockedTitle);
  const safeLockedItems = [...new Set(lockedItems.filter(Boolean))];
  const hasLockedInsights = safeLockedItems.length > 0;

  const isUnlocked = publicDetails || !hasLockedInsights || hasToolLeadAccess(toolId);

  const metricsHtml = metrics
    .map(
      (metric) => `
        <article class="tool-metric">
          <small>${escapeHtml(metric.label)}</small>
          <strong>${escapeHtml(metric.value)}</strong>
        </article>
      `
    )
    .join("");

  const visibleHtml = safeVisibleItems.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const revealedLockedItems = isUnlocked ? safeLockedItems : [];
  const lockedHtml = revealedLockedItems.length
    ? `<ul class="tool-result-list">${revealedLockedItems.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
    : `<p class="tool-result-panel-note">Detaylı katman gizli. E-posta girdikten sonra otomatik açılır.</p>`;
  const gateHtml = hasLockedInsights && !isUnlocked ? createToolLeadFormMarkup(toolId) : "";
  const lockedPanelStateClass = isUnlocked ? "is-unlocked" : "is-locked";
  const maskHtml = isUnlocked
    ? ""
    : `
      <div class="tool-result-mask" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </div>
    `;

  const safeSummaryClass = ["is-good", "is-mid", "is-alert"].includes(summaryClass) ? summaryClass : "is-mid";
  const safeCtaHref = escapeHtml(ctaHref || "#");

  container.classList.remove("hidden");
  container.innerHTML = `
    <div class="tool-result-summary ${safeSummaryClass}">
      <span>${escapeHtml(summaryLabel)}</span>
      <strong>${escapeHtml(summaryValue)}</strong>
    </div>
    <p class="tool-result-intro">${escapeHtml(intro)}</p>
    <div class="tool-result-metrics">${metricsHtml}</div>
    <div class="tool-result-columns">
      <section class="tool-result-panel">
        <h3>${escapeHtml(visibleTitle)}</h3>
        <ul class="tool-result-list">${visibleHtml}</ul>
      </section>
      <section class="tool-result-panel tool-result-panel-locked ${lockedPanelStateClass}">
        <div class="tool-result-blur">
          ${maskHtml}
          <div class="tool-result-panel-copy">
            <h3>${escapeHtml(normalizedLockedTitle)}</h3>
            ${lockedHtml}
          </div>
        </div>
        <div class="tool-result-cta tool-result-cta-inline">
          ${gateHtml}
          <p class="tool-result-cta-label">${escapeHtml(ctaLabel)}</p>
          <p>${escapeHtml(ctaText)}</p>
          <a class="btn btn-primary" href="${safeCtaHref}">${publicDetails ? translate("Hizmeti incele", "Explore the service") : translate("İnceleme talebi oluştur", "Request a review")}</a>
        </div>
      </section>
    </div>
  `;

  if (!isUnlocked && hasLockedInsights) {
    bindToolLeadForm({
      container,
      toolId,
      summaryLabel,
      summaryValue,
    });
  }

  if (resolvedExtraCtaHref) {
    const cta = container.querySelector(".tool-result-cta");

    if (cta) {
      const extraWrap = document.createElement("div");
      extraWrap.className = "tool-result-extra-actions";

      const extraButton = document.createElement("a");
      extraButton.className = "btn btn-secondary";
      extraButton.href = resolvedExtraCtaHref;
      extraButton.target = "_blank";
      extraButton.rel = "noreferrer";
      extraButton.textContent = resolvedExtraCtaButtonText;
      extraWrap.appendChild(extraButton);

      if (resolvedExtraCtaText) {
        const extraText = document.createElement("p");
        extraText.className = "tool-result-extra-cta";
        extraText.textContent = resolvedExtraCtaText;
        extraWrap.appendChild(extraText);
      }

      cta.appendChild(extraWrap);
    }
  }
};

const getRoasState = () => {
  const revenue = getNumericValue("roasRevenue");
  const adSpend = getNumericValue("roasAdSpend");
  const cogs = getNumericValue("roasCogs");
  const shipping = getNumericValue("roasShipping");
  const feeRate = getNumericValue("roasFees");
  const returnRate = getNumericValue("roasReturns");
  const fixed = getNumericValue("roasFixed");

  const returnLoss = revenue * (returnRate / 100);
  const netRevenue = revenue - returnLoss;
  const fees = revenue * (feeRate / 100);
  const contributionBeforeAds = netRevenue - cogs - shipping - fees - fixed;
  const netProfit = contributionBeforeAds - adSpend;
  const actualRoas = revenue / adSpend;
  const margin = revenue > 0 ? (netProfit / revenue) * 100 : 0;
  const breakevenRoas = contributionBeforeAds > 0 ? revenue / contributionBeforeAds : 0;
  const maxCpa = contributionBeforeAds > 0 ? contributionBeforeAds / Math.max(revenue / 1000, 1) : 0;
  const adShare = revenue > 0 ? (adSpend / revenue) * 100 : 0;
  const breakEvenAdBudget = Math.max(0, contributionBeforeAds);

  const leaks = [
    { label: "Ürün maliyeti", value: cogs },
    { label: "Reklam harcaması", value: adSpend },
    { label: "Kargo / operasyon", value: shipping },
    { label: "Komisyon", value: fees },
    { label: "İade kaybı", value: returnLoss },
    { label: "Sabit gider", value: fixed },
  ]
    .sort((left, right) => right.value - left.value)
    .slice(0, 3);

  const visibleNotes = [];
  if (netProfit < 0) {
    visibleNotes.push("Net tabloda zarar görünüyor. Yüksek ROAS tek başına sağlıklı bir tablo kurmuyor.");
  } else {
    visibleNotes.push("Net tabloda kâr kalıyor. Ölçekleme öncesi marjı korumak kritik.");
  }

  if (margin < 8) {
    visibleNotes.push("Kâr marjı dar. Reklam büyürken küçük sapmalar bile kârlılığı silebilir.");
  } else if (margin < 18) {
    visibleNotes.push("Marj orta seviyede. Kanal bazlı optimizasyonla rahatlama alanı var.");
  } else {
    visibleNotes.push("Marj güvenli bölgede. Bütçe artışı öncesi ölçek disiplini kurmak mantıklı.");
  }

  if (actualRoas < 2) {
    visibleNotes.push("ROAS düşük. Teklif, kreatif ve ürün katkı payı birlikte ele alınmalı.");
  } else if (actualRoas < 3.5) {
    visibleNotes.push("ROAS fena değil ama maliyet tarafı sıkı yönetilmezse kâr kolay erir.");
  } else {
    visibleNotes.push("ROAS güçlü görünüyor. Asıl soru bunun sürdürülebilir kâr üretip üretmediği.");
  }

  if (adShare > 30) {
    visibleNotes.push("Reklam payı ciroya göre çok yüksek. Ölçekleme öncesi teklif yapısı ve sepet katkısı yeniden bakılmalı.");
  } else if (adShare > 18) {
    visibleNotes.push("Reklam gideri ciro tarafında hissedilir baskı kuruyor. Kârlılık öncesi dikkatli büyüme gerekir.");
  } else {
    visibleNotes.push("Reklam payı kontrollü görünüyor; asıl belirleyici ürün ve operasyon maliyetleri oluyor.");
  }

  const advancedNotes = [
    `Başabaş ROAS eşiği yaklaşık ${formatNumber(breakevenRoas, 2)}. Bunun altı kampanya kârlılığını hızla aşındırır.`,
    `Başabaş reklam tavanı yaklaşık ${formatTry(breakEvenAdBudget)} seviyesinde. Bunun üstü kârı eritmeye başlar.`,
    `Maksimum güvenli edinme baskısı yaklaşık ${formatTry(maxCpa)} seviyesinde. Kanal bazlı CPO bundan sapıyorsa bütçe revizyonu gerekir.`,
    `En büyük kâr sızıntıları: ${leaks.map((item) => `${item.label} (${formatTry(item.value)})`).join(", ")}.`,
    margin < 10
      ? "Ölçekleme yerine önce teklif, ürün sepeti ve operasyon maliyetlerini optimize etmeniz gerekir."
      : "Ölçekleme mümkün, ancak kanal bazlı kârlılık kırılımı ve iade etkisiyle birlikte izlenmelidir.",
    returnRate > 5
      ? "İade oranı yükselmiş görünüyor. Kreatif vaatleri ve ürün sayfası beklentisini hizalamak kritik."
      : "İade tarafı şu an kontrol altında; asıl baskı reklam veya ürün maliyetinde yoğunlaşıyor.",
  ];

  return {
    summaryClass: netProfit >= 0 ? "is-good" : "is-alert",
    summaryValue: netProfit >= 0 ? "Kârlılık var" : "Kritik kâr baskısı",
    intro: `Ciro ${formatTry(revenue)}, reklam harcaması ${formatTry(adSpend)} ve tüm temel giderler birlikte ele alındığında net sonuç ${formatTry(netProfit)} çıkıyor.`,
    metrics: [
      { label: "Gerçekleşen ROAS", value: formatNumber(actualRoas, 2) },
      { label: "Net kâr", value: formatTry(netProfit) },
      { label: "Kâr marjı", value: `%${formatNumber(margin, 1)}` },
      { label: "Reklam payı", value: `%${formatNumber(adShare, 1)}` },
    ],
    visibleItems: visibleNotes.slice(0, 4),
    lockedItems: advancedNotes.slice(0, 5),
  };
};

const analyzeRoas = (result) => {
  const state = getRoasState();

  renderToolResult({
    container: result,
    summaryLabel: "Ön karar",
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: "Açık sonuçlar",
    visibleItems: state.visibleItems,
    lockedTitle: "Kilitli stratejik katman",
    lockedItems: state.lockedItems,
    ctaLabel: "E-Ticaret Danışmanlığı",
    ctaText: "Bu analizin tam sürümünde kampanya ve ürün kârlılık katmanını birlikte açıyoruz.",
    ctaHref: "index.html#iletisim",
  });
};

const getSeoState = () => {
  const address = parseWebAddress(getValue("seoDomain"));
  const { hostname } = address;
  const loadTime = getNumericValue("seoLoadTime");
  const indexedPages = getNumericValue("seoIndexedPages");
  const brokenPages = getNumericValue("seoBrokenPages");
  const titleCoverage = getNumericValue("seoTitleCoverage");
  const schema = getValue("seoSchema");
  const gsc = getValue("seoGsc");
  const https = getValue("seoHttps");

  let score = 100;
  const visibleNotes = [];
  const criticalIssues = [];
  const hasPath = address.pathname !== "/";
  const usesPunycode = hostname.split(".").some((label) => label.startsWith("xn--"));

  if (loadTime > 5) {
    score -= 28;
    criticalIssues.push(translate("Mobil yükleme 5 saniyeyi aşıyor. Yavaş sayfa şablonlarını önceliklendirin.", "Mobile load time exceeds 5 seconds. Prioritize slow page templates."));
  } else if (loadTime > 3.5) {
    score -= 14;
    visibleNotes.push(translate("Mobil yükleme 3,5 saniyeyi aşıyor. En ağır görselleri ve betikleri kontrol edin.", "Mobile load time exceeds 3.5 seconds. Review the heaviest images and scripts."));
  } else {
    visibleNotes.push(translate("Mobil yükleme 3,5 saniyenin altında veya bu eşikte.", "Mobile load time is 3.5 seconds or less."));
  }

  if (indexedPages < 10) {
    score -= 16;
    criticalIssues.push(translate("On sayfadan azı indekste. Bu sayıyı dizine girmesini beklediğiniz sayfalarla karşılaştırın.", "Fewer than ten pages are indexed. Compare this count with the pages you expect Google to index."));
  } else {
    visibleNotes.push(translate(`Girilen indeksli sayfa sayısı ${formatNumber(indexedPages, 0)}.`, `Reported indexed pages: ${formatNumber(indexedPages, 0)}.`));
  }

  if (brokenPages > 5) {
    score -= 16;
    criticalIssues.push(translate("Beşten fazla hatalı adres var. Önce ziyaretçi alan sayfalardaki ve site içi bağlantılardaki hataları çözün.", "More than five URLs return errors. Start with pages that receive visits and errors linked from your site."));
  } else if (brokenPages > 0) {
    score -= 8;
    visibleNotes.push(translate("Girilen hata adreslerini gözden geçirin. Dahili bağlantıları doğru hedeflere yöneltin.", "Review the URLs counted as errors. Point internal links to the right destinations."));
  }

  if (titleCoverage < 70) {
    score -= 18;
    criticalIssues.push(translate("Başlık ve açıklama kapsaması %70’in altında. Önce önemli açılış sayfalarını tamamlayın.", "Title and description coverage is below 70%. Start with your main landing pages."));
  } else if (titleCoverage < 90) {
    score -= 8;
    visibleNotes.push(translate("Başlık ve açıklama kapsaması %70–90 arasında. Eksikleri şablon bazında kontrol edin.", "Title and description coverage is between 70% and 90%. Review gaps by template."));
  } else {
    visibleNotes.push(translate("Başlık ve açıklama kapsaması en az %90.", "Title and description coverage is at least 90%."));
  }

  if (schema === "none") {
    score -= 10;
    criticalIssues.push(translate("Yapısal veri kullanılmıyor. Uygun sayfa türleri için desteklenen işaretlemeleri değerlendirin.", "No structured data was reported. Review the markup available for your page types."));
  } else if (schema === "partial") {
    score -= 4;
    visibleNotes.push(translate("Yapısal veri kısmi. Önemli şablonlardaki işaretlemeyi test edin.", "Structured data is partial. Test markup on your main templates."));
  }

  if (gsc === "no") {
    score -= 8;
    criticalIssues.push(translate("Search Console etkin değil. Dizine ekleme verisi için site mülkünü doğrulayın.", "Search Console is inactive. Verify your property to get indexing data."));
  }

  if (https === "no") {
    score -= 22;
    criticalIssues.push(translate("HTTPS etkin değil. SSL sertifikasını ve HTTP’den HTTPS’ye geçişi kontrol edin.", "HTTPS is inactive. Review the certificate and migration from HTTP to HTTPS."));
  }

  if (usesPunycode) {
    visibleNotes.push(translate("Uluslararası alan adının tarayıcıda ve arama sonucunda nasıl yazıldığını kontrol edin.", "Check how the internationalized domain is displayed in browsers and search results."));
  }

  if (hostname.includes("-")) {
    visibleNotes.push(translate("Alan adında tire kullanılıyor. Marka adının doğru ve tutarlı yazıldığını kontrol edin.", "The domain contains a hyphen. Check that the brand name appears consistently."));
  }

  if (hostname.split(".").length > 3) {
    visibleNotes.push(translate("Adres birden fazla alt alan içeriyor. İndeks ölçümlerini doğru alt alanla eşleştirin.", "The hostname has several subdomains. Make sure your indexing data covers the right host."));
  }

  if (hasPath) {
    visibleNotes.push(translate("Bir sayfa yolu girildi. Ölçümlerin ilgili sayfaya ve siteye ait olduğunu kontrol edin.", "A page path was entered. Check that the measurements refer to the intended page and site."));
  }

  if (hostname.length > 28) {
    visibleNotes.push(translate("Alan adı uzun görünüyor. Marka adının arama sonucunda nasıl göründüğünü inceleyin.", "The hostname is long. Review how the brand name appears in search results."));
  }

  score = Math.max(12, Math.min(100, score));

  const summaryValue = score >= 80
    ? translate("Sağlam temel", "Solid foundation")
    : score >= 55
      ? translate("Geliştirilebilir yapı", "Room for improvement")
      : translate("Teknik açıklar yüksek", "Significant technical gaps");
  const summaryClass = score >= 80 ? "is-good" : score >= 55 ? "is-mid" : "is-alert";

  if (!criticalIssues.length) {
    criticalIssues.push(translate("Girilen ölçümlerde öncelikli bir açık görünmüyor. Önemli şablonları tek tek kontrol edin.", "The inputs show no urgent gaps. Review each of your main templates individually."));
  }

  return {
    summaryValue,
    summaryClass,
    intro: translate(`${hostname} için teknik hazırlık puanı ${formatNumber(score, 0)}/100. Puan, girdiğiniz ölçümlerden hesaplanır.`, `Technical SEO readiness for ${hostname} is ${formatNumber(score, 0)}/100 based on the measurements you entered.`),
    metrics: [
      { label: translate("Teknik SEO puanı", "Technical SEO score"), value: `${formatNumber(score, 0)} / 100` },
      { label: translate("Mobil yüklenme", "Mobile load time"), value: `${formatNumber(loadTime, 1)} ${translate("sn", "s")}` },
      { label: translate("Meta kapsama", "Metadata coverage"), value: new Intl.NumberFormat(isEnglish ? "en" : "tr-TR", { style: "percent" }).format(titleCoverage / 100) },
      { label: translate("İndeksli sayfa", "Indexed pages"), value: formatNumber(indexedPages, 0) },
      { label: translate("Kırık sayfa / hata", "Broken URLs / errors"), value: formatNumber(brokenPages, 0) },
    ],
    visibleItems: visibleNotes.slice(0, 4),
    lockedItems: criticalIssues,
  };
};

const analyzeSeo = (result) => {
  const state = getSeoState();

  renderToolResult({
    container: result,
    summaryLabel: translate("Teknik görünüm", "Technical overview"),
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: translate("Ölçüm notları", "Observations"),
    visibleItems: state.visibleItems,
    lockedTitle: translate("Öncelikli kontroller", "Checks to prioritize"),
    lockedItems: state.lockedItems,
    publicDetails: true,
    ctaLabel: translate("Teknik SEO danışmanlığı", "Technical SEO consulting"),
    ctaText: translate("Sayfa bazlı denetim ve uygulama desteği için hizmet kapsamını inceleyin.", "Explore the service for a page-by-page audit and implementation support."),
    ctaHref: translate("seo-geo-danismanligi.html", "seo-geo-danismanligi-en.html"),
  });
};

const getAcademyState = () => {
  const values = [
    getNumericValue("academyStoreStage"),
    getNumericValue("academyAds"),
    getNumericValue("academyAnalytics"),
    getNumericValue("academyCreative"),
    getNumericValue("academyCatalog"),
    getNumericValue("academyConsistency"),
  ];

  const score = values.reduce((total, value) => total + value, 0);

  let level = "";
  let summaryClass = "";
  let nextTrack = "";
  let recommendedProgram = "Dijital pazarlama temeli";

  if (score <= 8) {
    level = "Temel seviye";
    summaryClass = "is-alert";
    nextTrack = "Önce temel mağaza ve reklam mantığı oturmalı.";
  } else if (score <= 16) {
    level = "Gelişen seviye";
    summaryClass = "is-mid";
    nextTrack = "Sistem kurulduktan sonra ölçüm ve kreatif tekrarına geçilmesi gerekir.";
  } else {
    level = "Uygulayan seviye";
    summaryClass = "is-good";
    nextTrack = "İleri modülde rapor okuma, optimizasyon ve ölçekleme katmanı açılabilir.";
  }

  if (values[0] + values[4] <= 4) {
    recommendedProgram = "Etsy veya Shopify temeli";
  } else if (values[1] + values[2] <= 4) {
    recommendedProgram = "Meta Ads ve Google Ads";
  } else if (values[3] <= 2) {
    recommendedProgram = "Kreatif ve teklif uygulaması";
  }

  const gaps = [];
  if (values[0] <= 2) gaps.push("Mağaza veya proje temeli");
  if (values[1] <= 2) gaps.push("Reklam paneli ve kampanya kurgusu");
  if (values[2] <= 2) gaps.push("Ölçümleme ve rapor okuma");
  if (values[3] <= 2) gaps.push("Kreatif üretim ve test sistemi");
  if (values[4] <= 2) gaps.push("Ürün / katalog düzeni");
  if (values[5] <= 2) gaps.push("Haftalık uygulama disiplini");

  while (gaps.length < 3) {
    gaps.push("Bir üst seviyede optimizasyon modülü");
  }

  const strengths = [];
  if (values[0] >= 4) strengths.push("Mağaza veya operasyon temeliniz hazır.");
  if (values[1] >= 4) strengths.push("Reklam panelinde temel kararları okuyabiliyorsunuz.");
  if (values[2] >= 4) strengths.push("Metrik okuma farkındalığınız oluşmuş.");
  if (values[3] >= 4) strengths.push("Kreatif tekrar disiplini kurulmuş.");
  if (values[4] >= 4) strengths.push("Ürün ve teklif yapınız düzenli görünüyor.");
  if (values[5] >= 4) strengths.push("Süreklilik tarafı güçlü görünüyor.");

  if (strengths.length === 0) {
    strengths.push("Başlangıç seviyesi için doğru yerdesiniz; en büyük avantajınız temel akış kurabilecek olmanız.");
  }

  return {
    summaryValue: level,
    summaryClass,
    intro: `Toplam skorunuz ${formatNumber(score, 0)}/24. ${nextTrack}`,
    metrics: [
      { label: "Seviye skoru", value: `${formatNumber(score, 0)} / 24` },
      { label: "Hazır olunan katman", value: level },
      { label: "Önerilen yön", value: score <= 16 ? "Temel + uygulama" : "Uygulama + optimizasyon" },
      { label: "İlk öneri", value: recommendedProgram },
    ],
    visibleItems: strengths.slice(0, 3),
    lockedItems: [
      `Eksik olduğunuz ilk 3 konu: ${gaps.slice(0, 3).join(", ")}.`,
      `İlk bakışta size en yakın başlangıç programı: ${recommendedProgram}.`,
      score <= 8
        ? "Önerilen müfredat sırası: mağaza temeli, içerik dili, reklam mantığı, temel metrikler."
        : score <= 16
        ? "Önerilen müfredat sırası: katalog düzeni, ölçümleme, kreatif test, reklam optimizasyonu."
        : "Önerilen müfredat sırası: veri okuma, teklif optimizasyonu, kreatif rotasyonu, ölçekleme disiplini.",
      "Canlı ders ve tekrar izlenebilir modül akışı bu seviyeye göre kişiselleştirilir.",
    ],
  };
};

const analyzeAcademy = (result) => {
  const state = getAcademyState();

  renderToolResult({
    container: result,
    summaryLabel: "Eğitim seviyesi",
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: "Açık görünen güçlü taraflar",
    visibleItems: state.visibleItems,
    lockedTitle: "Blur altındaki eksik konular ve müfredat",
    lockedItems: state.lockedItems,
    ctaLabel: "Lumina Akademi",
    ctaText: "Eksik olduğunuz modülleri ve hangi eğitimle başlamanız gerektiğini birlikte netleştiriyoruz.",
    ctaHref: "akademi.html#iletisim",
  });
};

const getCyberState = () => {
  const parsedUrl = parseWebAddress(getValue("cyberUrl"));

  const payment = getNumericValue("cyberPayment");
  const whatsapp = getNumericValue("cyberWhatsapp");
  const docs = getNumericValue("cyberDocs");
  const urgency = getNumericValue("cyberUrgency");

  let risk = payment + whatsapp + docs + urgency;
  const visibleNotes = [];
  const lockedNotes = [];
  const urlFingerprint = `${parsedUrl.hostname}${parsedUrl.pathname}${parsedUrl.search}`.toLowerCase();
  const suspiciousKeywordPattern = /(login|signin|verify|wallet|account|secure|bank|payment|checkout|odeme|kargo|cargo|confirm|auth|gift|claim)/i;
  const riskyTlds = [".xyz", ".top", ".click", ".live", ".shop", ".site"];
  const queryParamCount = Array.from(parsedUrl.searchParams.keys()).length;

  if (parsedUrl.protocol !== "https:") {
    risk += 3;
    lockedNotes.push("Bağlantı HTTPS kullanmıyor. Bu, güven sinyalini doğrudan zayıflatıyor.");
  } else {
    visibleNotes.push("Bağlantı HTTPS kullanıyor; bu tek başına güvenli olduğu anlamına gelmez.");
  }

  if (shorteners.has(parsedUrl.hostname.toLowerCase())) {
    risk += 3;
    lockedNotes.push("Kısa link servisi kullanılıyor. Nihai hedef kullanıcıdan saklanıyor olabilir.");
  }

  if (isIpAddress(parsedUrl.hostname)) {
    risk += 3;
    lockedNotes.push("Alan adı yerine IP adresi kullanılıyor. Bu davranış normal kurumsal akışta nadir görülür.");
  }

  if (containsSuspiciousChars(parsedUrl.hostname)) {
    risk += 3;
    lockedNotes.push("Hostname içinde olağandışı karakterler var. Taklit veya gizleme girişimi olabilir.");
  }

  if (parsedUrl.hostname.includes("xn--")) {
    risk += 2;
    lockedNotes.push("Alan adında punycode kullanımı var. Taklit veya maskeleme ihtimali ayrıca değerlendirilmelidir.");
  }

  if (parsedUrl.username || parsedUrl.password) {
    risk += 3;
    lockedNotes.push("URL içinde kullanıcı adı veya parola bilgisi geçiyor. Bu yüksek risk sinyalidir.");
  }

  if (suspiciousKeywordPattern.test(urlFingerprint)) {
    risk += 2;
    lockedNotes.push("URL yapısı giriş, doğrulama veya ödeme baskısı kuran anahtar kelimeler içeriyor.");
  }

  if (riskyTlds.some((suffix) => parsedUrl.hostname.endsWith(suffix))) {
    risk += 2;
    lockedNotes.push("Alan adı uzantısı yüksek riskli vakalarda sık görülen bir gruba yakın.");
  }

  if (parsedUrl.hostname.split(".").length > 3) {
    risk += 1;
    visibleNotes.push("Alan adı yapısı fazla katmanlı. Yönlendirme zinciri ayrıca kontrol edilmeli.");
  }

  if (parsedUrl.pathname.length > 48 || parsedUrl.search.length > 70) {
    risk += 1;
    visibleNotes.push("URL yapısı normalden karmaşık görünüyor.");
  }

  if (queryParamCount >= 5) {
    risk += 1;
    visibleNotes.push("Bağlantı çok sayıda parametre içeriyor. Yönlendirme ve izleme davranışı kontrol edilmeli.");
  }

  if (payment >= 4) {
    visibleNotes.push("Ödeme talebi bulunduğu için risk değerlendirmesi daha kritik hale geliyor.");
  }

  if (whatsapp >= 2) {
    lockedNotes.push("WhatsApp veya DM yönlendirmesi, kullanıcıyı platform dışına çekme sinyali üretiyor.");
  }

  if (docs >= 3) {
    lockedNotes.push("Kimlik veya kart görseli talebi var. Bu, dolandırıcılık vakalarında sık görülen yüksek risk göstergesi.");
  }

  if (urgency >= 4) {
    lockedNotes.push("Dil tonu acele ve baskı içeriyor. Bu, phishing ve sahte tahsilat senaryolarında sık görülür.");
  }

  let summaryValue = "Düşük risk sinyali";
  let summaryClass = "is-good";

  if (risk >= 12) {
    summaryValue = "Yüksek risk sinyali";
    summaryClass = "is-alert";
  } else if (risk >= 6) {
    summaryValue = "Orta risk sinyali";
    summaryClass = "is-mid";
  }

  if (!lockedNotes.length) {
    lockedNotes.push("URL tarafında ek risk sinyali yakalanmadı; karar yine alan adı, talep tipi ve yönlendirme bağlamıyla okunmalı.");
  }

  return {
    summaryValue,
    summaryClass,
    intro: `${parsedUrl.hostname} için oluşturulan ön tarama skoru ${formatNumber(risk, 0)} risk puanı üretti. Bu sonuç görünür URL ve davranış sinyallerine dayanıyor.`,
    metrics: [
      { label: "Risk puanı", value: `${formatNumber(risk, 0)} / 20+` },
      { label: "Alan adı", value: parsedUrl.hostname },
      { label: "Protokol", value: parsedUrl.protocol.replace(":", "").toUpperCase() },
      { label: "Parametre sayısı", value: `${queryParamCount}` },
    ],
    visibleItems: visibleNotes.slice(0, 4),
    lockedItems: lockedNotes.slice(0, 4),
  };
};

const analyzeCyber = (result) => {
  const state = getCyberState();

  renderToolResult({
    container: result,
    summaryLabel: "Risk özeti",
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: "Açık görünen sinyaller",
    visibleItems: state.visibleItems,
    lockedTitle: "Blur altındaki detaylı güvenlik katmanı",
    lockedItems: state.lockedItems,
    ctaLabel: "Siber Güvenlik Paketi",
    ctaText: "Detaylı incelemede port, açık yüzey ve vaka sinyallerini uzman değerlendirmesiyle açıyoruz.",
    ctaHref: "iletisim.html",
  });
};

const getDiscountState = () => {
  const original = getValue("discountOriginalPrice");
  const sale = getValue("discountSalePrice");
  const rate = getValue("discountPercent");
  if ([original, sale, rate].filter(Boolean).length < 2) {
    return null;
  }

  const discountFactor = 1 - Number(rate) / 100;
  const basePrice = original ? Number(original) : Number(sale) / discountFactor;
  const discountedPrice = sale ? Number(sale) : basePrice * discountFactor;
  if (basePrice <= 0 || discountedPrice > basePrice || !Number.isFinite(basePrice)) {
    return { invalid: true };
  }
  const discountPercent = ((basePrice - discountedPrice) / basePrice) * 100;

  const savings = basePrice - discountedPrice;
  const calculationMode =
    !original
      ? "İndirimliden indirimsiz fiyat"
      : !sale
      ? "İndirimsizden indirimli fiyat"
      : "İki fiyat arasından oran";

  return {
    summaryValue: discountPercent >= 40 ? "Güçlü kampanya" : discountPercent >= 15 ? "Standart indirim" : "Düşük indirim",
    summaryClass: discountPercent >= 40 ? "is-good" : discountPercent >= 15 ? "is-mid" : "is-alert",
    intro: `İndirimsiz fiyat ${formatTry(basePrice)}, indirimli fiyat ${formatTry(discountedPrice)} ve hesaplanan oran %${formatNumber(discountPercent, 1)}.`,
    metrics: [
      { label: "İndirimsiz fiyat", value: formatTry(basePrice) },
      { label: "İndirimli fiyat", value: formatTry(discountedPrice) },
      { label: "İndirim oranı", value: `%${formatNumber(discountPercent, 1)}` },
      { label: "Tasarruf", value: formatTry(savings) },
    ],
    visibleItems: [
      `Toplam indirim tutarı ${formatTry(savings)} seviyesinde.`,
      `Hesap modu: ${calculationMode}.`,
      discountPercent >= 40
        ? "Kampanya algısı güçlü görünüyor; marj tarafını ayrıca kontrol etmek gerekir."
        : "Fiyat farkı kullanıcıya görünür, ancak teklif mesajı ile desteklenirse daha iyi çalışır.",
      !original
        ? "İndirimli fiyattan indirimsiz fiyat geriye doğru hesaplandı."
        : !sale
        ? "İndirimsiz fiyat ve oran üzerinden yeni fiyat hesaplandı."
        : "İki fiyat üzerinden indirim oranı netleşti.",
    ],
    lockedItems: [
      "Kademeli kampanya önerisi ve eşik fiyat yorumu tam analizde açılır.",
      "Ürün marjı ve reklam maliyeti ile birlikte değerlendirilince daha doğru karar verilir.",
      "Aynı teklif için psikolojik fiyat kırılımı ve paketleme önerileri ayrı raporda sunulur.",
    ],
  };
};

const analyzeDiscount = (result, showError) => {
  const state = getDiscountState();
  if (!state) {
    showError(isEnglish ? "Enter any two of the three values to calculate the discount." : "İndirim hesabı için üç alandan en az ikisini doldurun.");
    return;
  }
  if (state.invalid) {
    showError(isEnglish ? "The original price must be positive and the sale price cannot exceed it." : "İndirimsiz fiyat sıfırdan büyük olmalı. İndirimli fiyat bu tutarı aşamaz.", "discountSalePrice");
    return;
  }

  renderToolResult({
    container: result,
    summaryLabel: "Hesap özeti",
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: "Açık sonuçlar",
    visibleItems: state.visibleItems,
    lockedTitle: "Kilitli kampanya katmanı",
    lockedItems: state.lockedItems,
    ctaLabel: "E-Ticaret Danışmanlığı",
    ctaText: "Fiyatı yalnız hesaplamak değil, satışa dönen teklif yapısına çevirmek için birlikte ilerleyebiliriz.",
    ctaHref: "index.html#iletisim",
  });
};

const getPercentageState = () => {
  const mode = getValue("percentageMode") || "part";
  const valueA = getNumericValue("percentageValueA");
  const valueB = getNumericValue("percentageValueB");
  const direction = getValue("percentageDirection") || "increase";

  if (mode === "part") {
    const result = (valueA * valueB) / 100;
    return {
      summaryValue: "Yüzde hesabı hazır",
      summaryClass: "is-good",
      intro: `${formatNumber(valueA, 2)} sayısının %${formatNumber(valueB, 2)} değeri ${formatNumber(result, 2)} olarak hesaplandı.`,
      metrics: [
        { label: "Ana sayı", value: formatNumber(valueA, 2) },
        { label: "Yüzde oranı", value: `%${formatNumber(valueB, 2)}` },
        { label: "Sonuç", value: formatNumber(result, 2) },
      ],
      visibleItems: [
        `Hesap modu: bir sayının yüzdesi.`,
        `Sonuç doğrudan ${formatNumber(result, 2)} seviyesinde.`,
        valueB >= 50
          ? "Yüzde oranı yüksek olduğu için sonuç ana sayının büyük kısmını temsil ediyor."
          : "Yüzde oranı orta veya düşük olduğu için sonuç ana sayının bir alt dilimini gösteriyor.",
      ],
      lockedItems: [
        "Fiyat kırılımı ve teklif dili yorumu detaylı analizde açılır.",
        "Bu oran kampanya, zam veya indirim kurgusuna nasıl döner ayrıca planlanır.",
        "Ticari sayfalarda psikolojik eşik kontrolü ayrıca yorumlanır.",
      ],
    };
  }

  if (mode === "ratio") {
    const result = (valueA / valueB) * 100;
    return {
      summaryValue: "Oran hesabı hazır",
      summaryClass: result <= 100 ? "is-good" : "is-mid",
      intro: `${formatNumber(valueA, 2)} değeri, ${formatNumber(valueB, 2)} sayısının yaklaşık %${formatNumber(result, 2)} karşılığına denk geliyor.`,
      metrics: [
        { label: "İlk değer", value: formatNumber(valueA, 2) },
        { label: "İkinci değer", value: formatNumber(valueB, 2) },
        { label: "Yüzde sonucu", value: `%${formatNumber(result, 2)}` },
      ],
      visibleItems: [
        "Hesap modu: bir sayı diğer sayının yüzde kaçı.",
        result > 100
          ? "İlk değer ikinci değerden büyük olduğu için oran %100'ü aştı."
          : "İlk değer ikinci değerin altında kaldığı için oran %100'ün altında.",
        "Oran hesabı teklif, tamamlama ve hedef takibinde doğrudan kullanılabilir.",
      ],
      lockedItems: [
        "Oran yorumunun satış hedefiyle eşleştirilmiş sürümü detaylı katmanda açılır.",
        "Yüzde sonucunun kampanya ya da fiyatlandırma etkisi ayrıca planlanır.",
        "Hedef tamamlama veya KPI eşik yorumu profesyonel katmanda açılır.",
      ],
    };
  }

  const delta = (valueA * valueB) / 100;
  const result = direction === "decrease" ? valueA - delta : valueA + delta;

  return {
    summaryValue: direction === "decrease" ? "Azalış hesabı hazır" : "Artış hesabı hazır",
    summaryClass: "is-good",
    intro: `${formatNumber(valueA, 2)} değeri, %${formatNumber(valueB, 2)} ${direction === "decrease" ? "azalış" : "artış"} ile ${formatNumber(result, 2)} oluyor.`,
    metrics: [
      { label: "Başlangıç", value: formatNumber(valueA, 2) },
      { label: "Değişim", value: `%${formatNumber(valueB, 2)}` },
      { label: "Yeni değer", value: formatNumber(result, 2) },
    ],
    visibleItems: [
      `Hesap modu: yüzde ${direction === "decrease" ? "azalış" : "artış"}.`,
      `Sayısal fark ${formatNumber(delta, 2)} seviyesinde.`,
      direction === "decrease"
        ? "Bu çıktı indirim, kayıp veya düşüş hesaplarında kullanılabilir."
        : "Bu çıktı zam, artış veya hedef büyüme hesaplarında kullanılabilir.",
    ],
    lockedItems: [
      "Yeni değerin fiyat algısına etkisi detaylı yorum katmanında açılır.",
      "Oran büyüdükçe talep etkisi ve dönüşüm farkı ayrıca değerlendirilir.",
      "Ticari senaryolarda kâr marjı uyumu ek katmanda incelenir.",
    ],
  };
};

const analyzePercentage = (result, showError) => {
  if (getValue("percentageMode") === "ratio" && getNumericValue("percentageValueB") === 0) {
    showError(isEnglish ? "The second number must be greater than zero in ratio mode." : "Oran hesabında ikinci sayı sıfırdan büyük olmalı.", "percentageValueB");
    return;
  }

  const state = getPercentageState();

  renderToolResult({
    container: result,
    summaryLabel: "Hesap özeti",
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: "Açık sonuçlar",
    visibleItems: state.visibleItems,
    lockedTitle: "Kilitli yorum katmanı",
    lockedItems: state.lockedItems,
    ctaLabel: "Lumina Lab Pro",
    ctaText: "Sonucu fiyat, teklif veya büyüme kararına çevirmek için detaylı katman açılabilir.",
    ctaHref: "index.html#iletisim",
  });
};

const getVatState = () => {
  const mode = getValue("vatMode") || "net-to-gross";
  const amount = getNumericValue("vatAmount");
  const rate = getNumericValue("vatRate");

  let netAmount = amount;
  let grossAmount = amount;
  let vatAmount = 0;

  if (mode === "net-to-gross") {
    vatAmount = amount * (rate / 100);
    grossAmount = amount + vatAmount;
  } else {
    netAmount = amount / (1 + rate / 100);
    vatAmount = amount - netAmount;
  }

  return {
    summaryValue: "KDV hesabı hazır",
    summaryClass: "is-good",
    intro:
      mode === "net-to-gross"
        ? `KDV hariç ${formatTry(netAmount)} tutar için %${formatNumber(rate, 0)} oranında KDV eklendiğinde toplam ${formatTry(grossAmount)} oluyor.`
        : `KDV dahil ${formatTry(grossAmount)} tutarın içinde %${formatNumber(rate, 0)} oranında yaklaşık ${formatTry(vatAmount)} KDV bulunuyor.`,
    metrics: [
      { label: "KDV hariç", value: formatTry(netAmount) },
      { label: "KDV tutarı", value: formatTry(vatAmount) },
      { label: "KDV dahil", value: formatTry(grossAmount) },
    ],
    visibleItems: [
      `Seçilen KDV oranı %${formatNumber(rate, 0)} olarak uygulandı.`,
      mode === "net-to-gross"
        ? "Bu hesap net fiyata KDV eklenmiş son tutarı verir."
        : "Bu hesap toplam tutarın içindeki vergi kırılımını ayırır.",
      "Fatura, teklif ve fiyat etiketi hazırlarken doğrudan kullanılabilir.",
    ],
    lockedItems: [
      "KDV dahil fiyat algısı ve teklif etkisi detaylı yorum katmanında açılır.",
      "Brüt-net geçişlerinin marj etkisi birlikte yorumlanır.",
      "KDV oranına göre listeleme ve teklif stratejisi ayrıca planlanır.",
    ],
  };
};

const analyzeVat = (result) => {
  const state = getVatState();

  renderToolResult({
    container: result,
    summaryLabel: "Vergi özeti",
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: "Açık sonuçlar",
    visibleItems: state.visibleItems,
    lockedTitle: "Kilitli yorum katmanı",
    lockedItems: state.lockedItems,
    ctaLabel: "Fiyatlandırma Danışmanlığı",
    ctaText: "Vergi dahil fiyat yapısının satışa etkisini birlikte netleştirebiliriz.",
    ctaHref: "index.html#iletisim",
  });
};

const getMarginState = () => {
  const salePrice = getNumericValue("marginSalePrice");
  const costPrice = getNumericValue("marginCostPrice");
  const extraCost = getNumericValue("marginExtraCost");

  const totalCost = costPrice + extraCost;
  const profit = salePrice - totalCost;
  const margin = salePrice > 0 ? (profit / salePrice) * 100 : 0;
  const markup = totalCost > 0 ? (profit / totalCost) * 100 : 0;

  return {
    summaryValue: profit >= 0 ? "Marj görünüyor" : "Zarar görünüyor",
    summaryClass: profit >= 0 ? (margin >= 20 ? "is-good" : "is-mid") : "is-alert",
    intro: `Satış fiyatı ${formatTry(salePrice)} ve toplam maliyet ${formatTry(totalCost)} için birim sonuç ${formatTry(profit)} seviyesinde.`,
    metrics: [
      { label: "Toplam maliyet", value: formatTry(totalCost) },
      { label: "Birim kâr", value: formatTry(profit) },
      { label: "Kâr marjı", value: `%${formatNumber(margin, 1)}` },
      { label: "Markup", value: `%${formatNumber(markup, 1)}` },
    ],
    visibleItems: [
      profit < 0
        ? "Satış fiyatı maliyeti karşılamıyor; bu ürün zararla ilerliyor."
        : "Satış fiyatı maliyeti karşılıyor; asıl konu marjın yeterli olup olmadığı.",
      margin < 10
        ? "Kâr marjı dar. Reklam ve operasyon sapması kârlılığı hızla silebilir."
        : margin < 20
        ? "Kâr marjı orta seviyede. Kanal maliyetleriyle birlikte takip edilmeli."
        : "Kâr marjı güvenli bölgede görünüyor.",
      extraCost > 0
        ? "Ek maliyet girildiği için sonuç operasyon giderlerini de hesaba katıyor."
        : "Ek maliyet alanı boş; paketleme veya operasyon gideri varsa dahil etmek gerekir.",
    ],
    lockedItems: [
      "Reklam maliyeti eklendiğinde net marj kırılımı detaylı katmanda açılır.",
      "Psikolojik fiyat eşiği ve bundle etkisi ayrıca yorumlanır.",
      "Bu marj yapısının kanal bazlı büyüme kapasitesi ayrıca planlanır.",
    ],
  };
};

const analyzeMargin = (result) => {
  const state = getMarginState();

  renderToolResult({
    container: result,
    summaryLabel: "Marj özeti",
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: "Açık sonuçlar",
    visibleItems: state.visibleItems,
    lockedTitle: "Kilitli stratejik katman",
    lockedItems: state.lockedItems,
    ctaLabel: "Lumina Danışmanlık",
    ctaText: "Marj sonucunu fiyatlandırma ve reklam stratejisine birlikte çevirebiliriz.",
    ctaHref: "index.html#iletisim",
  });
};

const getCommissionState = () => {
  const saleAmount = getNumericValue("commissionSaleAmount");
  const rate = getNumericValue("commissionRate");
  const fixedFee = getNumericValue("commissionFixedFee");

  const commissionAmount = saleAmount * (rate / 100) + fixedFee;
  const netAmount = saleAmount - commissionAmount;
  const effectiveRate = saleAmount > 0 ? (commissionAmount / saleAmount) * 100 : 0;

  return {
    summaryValue: netAmount >= 0 ? "Komisyon hesabı hazır" : "Tutar kontrol edilmeli",
    summaryClass: netAmount >= 0 ? "is-good" : "is-alert",
    intro: `${formatTry(saleAmount)} satış üzerinden toplam kesinti ${formatTry(commissionAmount)} ve elde kalan tutar ${formatTry(netAmount)} olarak hesaplandı.`,
    metrics: [
      { label: "Satış tutarı", value: formatTry(saleAmount) },
      { label: "Toplam komisyon", value: formatTry(commissionAmount) },
      { label: "Elde kalan", value: formatTry(netAmount) },
      { label: "Efektif oran", value: `%${formatNumber(effectiveRate, 2)}` },
    ],
    visibleItems: [
      fixedFee > 0
        ? "Sabit kesinti de dahil edilerek efektif komisyon oranı hesaplandı."
        : "Hesap yalnızca yüzdelik komisyon üzerinden yapıldı.",
      effectiveRate > rate
        ? "Sabit kesinti nedeniyle efektif oran liste oranından yukarı çıktı."
        : "Efektif oran komisyon oranına yakın görünüyor.",
      "Pazaryeri, ödeme altyapısı veya temsilci komisyonu için doğrudan kullanılabilir.",
    ],
    lockedItems: [
      "Komisyon sonrası net marjın yeterli olup olmadığı detaylı katmanda açılır.",
      "Pazaryeri ve site satışı arasındaki farklı senaryo karşılaştırması ayrıca planlanır.",
      "Kesinti azaltma ve fiyat revizyon stratejisi profesyonel katmanda yorumlanır.",
    ],
  };
};

const analyzeCommission = (result) => {
  const state = getCommissionState();

  renderToolResult({
    container: result,
    summaryLabel: "Kesinti özeti",
    summaryValue: state.summaryValue,
    summaryClass: state.summaryClass,
    intro: state.intro,
    metrics: state.metrics,
    visibleTitle: "Açık sonuçlar",
    visibleItems: state.visibleItems,
    lockedTitle: "Kilitli stratejik katman",
    lockedItems: state.lockedItems,
    ctaLabel: "Fiyat ve Kanal Danışmanlığı",
    ctaText: "Komisyon etkisini fiyatlandırma ve kanal seçimine birlikte bağlayabiliriz.",
    ctaHref: "index.html#iletisim",
  });
};

const submitEtsyAnalysisRequest = async (payload) => {
  const endpoint = resolveEtsyAnalysisEndpoint();

  if (/formsubmit\.co/i.test(endpoint)) {
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      formData.append(key, value || "Belirtilmedi");
    });

    formData.append("_subject", "Lumina Lab | Etsy Ürün ve Mağaza Analiz Talebi");
    formData.append("_template", "table");
    formData.append("_captcha", "true");
    formData.append("_honey", "");
    formData.append("sayfa", window.location.href);

    const response = await fetch(resolveFormsubmitAjaxEndpoint(endpoint), {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Etsy analysis form submission failed.");
    }

    const rawBody = await response.text();
    if (!rawBody) {
      return;
    }

    let body = {};
    try {
      body = JSON.parse(rawBody);
    } catch (_error) {
      body = {};
    }

    if (body.success === false || body.success === "false") {
      throw new Error("Etsy analysis form rejected.");
    }

    return;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      ...payload,
      source: "etsy-urun-analizi",
      page: window.location.href,
    }),
  });

  if (!response.ok) {
    throw new Error("Etsy analysis form submission failed.");
  }
};

const attachEtsyManualForm = () => {
  const form = document.getElementById("etsyManualForm");
  const result = document.getElementById("etsyManualResult");

  if (!form || !result) {
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (form.dataset.submitting === "true") {
      return;
    }

    if (!validateToolForm(form, result)) {
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    const payload = {
      ad_soyad: String(formData.get("ad_soyad") || "").trim(),
      eposta: String(formData.get("eposta") || "").trim(),
      telefon: String(formData.get("telefon") || "").trim(),
      magaza_adi: String(formData.get("magaza_adi") || "").trim(),
      magaza_linki: String(formData.get("magaza_linki") || "").trim(),
      ana_kategori: String(formData.get("ana_kategori") || "").trim(),
      aylik_siparis_adedi: String(formData.get("aylik_siparis_adedi") || "").trim(),
      ortalama_sepet_tutari: String(formData.get("ortalama_sepet_tutari") || "").trim(),
      hedef_ulke: String(formData.get("hedef_ulke") || "").trim(),
      analiz_hedefi: String(formData.get("analiz_hedefi") || "").trim(),
      ek_notlar: String(formData.get("ek_notlar") || "").trim(),
    };

    form.dataset.submitting = "true";
    submitButton?.setAttribute("disabled", "disabled");
    submitButton?.setAttribute("aria-busy", "true");

    renderToolLoading(result, "Etsy ürün ve mağaza analiz talebi gönderiliyor");

    try {
      await submitEtsyAnalysisRequest(payload);

      const submittedAt = new Intl.DateTimeFormat("tr-TR", {
        dateStyle: "long",
        timeStyle: "short",
      }).format(new Date());

      result.classList.remove("hidden");
      result.innerHTML = `
        <div class="tool-result-summary is-good">
          <span>Talep Durumu</span>
          <strong>Talep Alındı</strong>
        </div>
        <p class="tool-result-intro">Etsy ürün ve mağaza analizi talebiniz başarıyla ulaştı. Analizin sonucu mail ile iletilecektir.</p>
        <div class="tool-result-metrics">
          <article class="tool-metric">
            <small>İletişim e-postası</small>
            <strong>${escapeHtml(payload.eposta)}</strong>
          </article>
          <article class="tool-metric">
            <small>Ürün / mağaza bilgisi</small>
            <strong>${escapeHtml(payload.magaza_adi || payload.magaza_linki || "Belirtilmedi")}</strong>
          </article>
          <article class="tool-metric">
            <small>Talep zamanı</small>
            <strong>${escapeHtml(submittedAt)}</strong>
          </article>
        </div>
        <section class="tool-result-panel">
          <h3>Sonraki Adım</h3>
          <ul class="tool-result-list">
            <li>Talebiniz ekip tarafından manuel olarak değerlendirilecektir.</li>
            <li>Öncelikli aksiyonlar ve ürün notları e-posta ile paylaşılacaktır.</li>
            <li>Gerekirse ek veri için sizinle yine e-posta üzerinden iletişime geçilecektir.</li>
          </ul>
        </section>
      `;

      form.reset();
    } catch (_error) {
      result.classList.remove("hidden");
      result.innerHTML = `
        <div class="tool-result-summary is-alert">
          <span>Talep Durumu</span>
          <strong>Gönderim Başarısız</strong>
        </div>
        <p class="tool-result-intro">Form gönderimi sırasında bir sorun oluştu. Lütfen tekrar deneyin.</p>
      `;
    } finally {
      form.dataset.submitting = "false";
      submitButton?.removeAttribute("disabled");
      submitButton?.removeAttribute("aria-busy");
    }
  });
};

attachEtsyManualForm();

attachToolAction("roasAnalyzeBtn", "roasResult", analyzeRoas);
attachToolAction("seoAnalyzeBtn", "seoResult", analyzeSeo);
attachToolAction("academyAnalyzeBtn", "academyResult", analyzeAcademy);
attachToolAction("cyberAnalyzeBtn", "cyberResult", analyzeCyber);
attachToolAction("discountAnalyzeBtn", "discountResult", analyzeDiscount);
attachToolAction("percentageAnalyzeBtn", "percentageResult", analyzePercentage);
attachToolAction("vatAnalyzeBtn", "vatResult", analyzeVat);
attachToolAction("marginAnalyzeBtn", "marginResult", analyzeMargin);
attachToolAction("commissionAnalyzeBtn", "commissionResult", analyzeCommission);

(() => {
  if (!document.body || document.querySelector("[data-lumina-whatsapp-widget]")) {
    return;
  }

  const whatsappFlow = {
    question: "Hangi hizmeti almak istersiniz?",
    categories: {
      siber: {
        label: "Siber",
        followUp: "Siber tarafta hangi hizmetle ilgileniyorsunuz?",
        services: [
          "Supheli Link ve QR Analizi",
          "Dolandirici Mesaj Analizi",
          "Dolandiricilik Vaka Analizi",
          "Dark Web Maruziyet Izleme",
          "Marka ve Alan Adi Guvenligi",
          "Subdomain ve DNS Analizi",
        ],
      },
      akademi: {
        label: "Akademi",
        followUp: "Akademi tarafinda hangi egitimle ilgileniyorsunuz?",
        services: [
          "Etsy Egitim Programi",
          "Shopify Egitim Programi",
          "Meta Ads ve Google Ads Egitimi",
        ],
      },
      danismanlik: {
        label: "Danismanlik",
        followUp: "Danismanlik tarafinda hangi hizmetle ilgileniyorsunuz?",
        services: [
          "E-Ticaret Sitesi Kurulumu ve Panel Yonetimi",
          "Etsy Danismanligi",
          "Kurumsal ve Tek Sayfa Web Sitesi Kurulumu",
          "Sosyal Medya Yonetimi ve Yayin Plani",
          "Reklam Yonetimi ve Mentor Destegi",
        ],
      },
    },
  };

  const defaultWhatsappNumber = "905376431123";
  const whatsappNumber = String(window.LUMINA_WHATSAPP_NUMBER || defaultWhatsappNumber).replace(/\D/g, "");
  const widget = document.createElement("section");
  widget.className = "lumina-wa-widget";
  widget.dataset.luminaWhatsappWidget = "true";
  widget.innerHTML = `
    <button class="lumina-wa-fab" type="button" aria-label="WhatsApp destek panelini ac" aria-expanded="false" aria-controls="luminaWaPanel">
      <span class="lumina-wa-fab-icon" aria-hidden="true">
        <img src="assets/icons/whatsapp.svg" alt="" width="34" height="34" loading="eager" decoding="async" />
      </span>
      <span class="lumina-wa-fab-text">WhatsApp</span>
    </button>
    <aside class="lumina-wa-panel" id="luminaWaPanel" hidden>
      <header class="lumina-wa-header">
        <strong>WhatsApp Business</strong>
        <button class="lumina-wa-close" type="button" aria-label="WhatsApp panelini kapat">x</button>
      </header>
      <div class="lumina-wa-messages" data-wa-messages></div>
      <div class="lumina-wa-options" data-wa-options></div>
      <div class="lumina-wa-actions">
        <button class="lumina-wa-back" type="button" hidden>Geri</button>
        <a class="lumina-wa-send is-disabled" href="#" target="_blank" rel="noopener noreferrer" aria-disabled="true">WhatsApp'ta Devam Et</a>
      </div>
    </aside>
  `;

  document.body.appendChild(widget);

  const fabButton = widget.querySelector(".lumina-wa-fab");
  const panel = widget.querySelector(".lumina-wa-panel");
  const closeButton = widget.querySelector(".lumina-wa-close");
  const messageArea = widget.querySelector("[data-wa-messages]");
  const optionArea = widget.querySelector("[data-wa-options]");
  const backButton = widget.querySelector(".lumina-wa-back");
  const sendButton = widget.querySelector(".lumina-wa-send");

  const state = {
    step: "category",
    categoryKey: "",
    categoryLabel: "",
    serviceLabel: "",
  };

  const pushMessage = (text, role = "bot") => {
    if (!messageArea) {
      return;
    }

    const item = document.createElement("p");
    item.className = `lumina-wa-message ${role === "user" ? "is-user" : "is-bot"}`;
    item.textContent = text;
    messageArea.appendChild(item);
    messageArea.scrollTop = messageArea.scrollHeight;
  };

  const createOptionButtons = (items, onSelect) => {
    if (!optionArea) {
      return;
    }

    optionArea.innerHTML = "";
    items.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lumina-wa-option";
      button.textContent = item.label;
      button.addEventListener("click", () => onSelect(item));
      optionArea.appendChild(button);
    });
  };

  const setSendButtonState = (enabled) => {
    if (!sendButton) {
      return;
    }

    sendButton.classList.toggle("is-disabled", !enabled);
    sendButton.setAttribute("aria-disabled", String(!enabled));
    sendButton.tabIndex = enabled ? 0 : -1;
  };

  const buildWhatsAppLink = () => {
    const messageLines = [
      "Merhaba Lumina ekibi,",
      "Hizmet alimi icin bilgi almak istiyorum.",
      `Ana baslik: ${state.categoryLabel || "Belirtilmedi"}`,
      `Alt hizmet: ${state.serviceLabel || "Belirtilmedi"}`,
      `Sayfa: ${window.location.href}`,
    ];
    const encodedMessage = encodeURIComponent(messageLines.join("\n"));
    if (whatsappNumber) {
      return `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${encodedMessage}`;
    }

    return `https://api.whatsapp.com/send?text=${encodedMessage}`;
  };

  const updateSendButtonLink = () => {
    if (!sendButton) {
      return;
    }

    sendButton.href = buildWhatsAppLink();
    setSendButtonState(Boolean(state.categoryLabel && state.serviceLabel));
  };

  const showCategoryQuestion = () => {
    state.step = "category";
    state.categoryKey = "";
    state.categoryLabel = "";
    state.serviceLabel = "";

    if (messageArea) {
      messageArea.innerHTML = "";
    }

    pushMessage(whatsappFlow.question, "bot");
    createOptionButtons(
      Object.entries(whatsappFlow.categories).map(([key, value]) => ({ key, label: value.label })),
      ({ key, label }) => {
        const selectedCategory = whatsappFlow.categories[key];
        if (!selectedCategory) {
          return;
        }

        state.step = "service";
        state.categoryKey = key;
        state.categoryLabel = label;
        state.serviceLabel = "";

        pushMessage(label, "user");
        pushMessage(selectedCategory.followUp, "bot");

        createOptionButtons(
          selectedCategory.services.map((service) => ({ label: service })),
          ({ label: serviceLabel }) => {
            state.serviceLabel = serviceLabel;
            pushMessage(serviceLabel, "user");
            pushMessage("Hazir mesaj olusturuldu. WhatsApp'ta devam edebilirsiniz.", "bot");
            updateSendButtonLink();
          }
        );

        if (backButton) {
          backButton.hidden = false;
        }

        updateSendButtonLink();
      }
    );

    if (backButton) {
      backButton.hidden = true;
    }

    updateSendButtonLink();
  };

  const openPanel = () => {
    if (!panel || !fabButton) {
      return;
    }

    panel.hidden = false;
    widget.classList.add("is-open");
    fabButton.setAttribute("aria-expanded", "true");
  };

  const closePanel = () => {
    if (!panel || !fabButton) {
      return;
    }

    widget.classList.remove("is-open");
    fabButton.setAttribute("aria-expanded", "false");
    panel.hidden = true;
  };

  fabButton?.addEventListener("click", () => {
    if (widget.classList.contains("is-open")) {
      closePanel();
      return;
    }

    openPanel();
  });

  closeButton?.addEventListener("click", closePanel);

  backButton?.addEventListener("click", showCategoryQuestion);

  sendButton?.addEventListener("click", (event) => {
    if (sendButton.classList.contains("is-disabled")) {
      event.preventDefault();
    }
  });

  document.addEventListener("click", (event) => {
    if (!widget.classList.contains("is-open")) {
      return;
    }

    if (!widget.contains(event.target)) {
      closePanel();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && widget.classList.contains("is-open")) {
      closePanel();
    }
  });

  showCategoryQuestion();
})();
})();
