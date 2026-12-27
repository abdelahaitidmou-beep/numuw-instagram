(function () {
  const WHATSAPP_NUMBER = "212649145415";

  const services = {
    followers: { label: "متابعين إنستغرام", usdPer1k: 1.0 },
    likes: { label: "لايكات إنستغرام", usdPer1k: 0.3 },
    views: { label: "مشاهدات إنستغرام", usdPer1k: 0.2 }
  };

  const currencies = {
    USD: { symbol: "$", rate: 1, prefix: true },
    MAD: { symbol: "د.م.", rate: 10, prefix: false },
    SAR: { symbol: "ر.س.", rate: 3.75, prefix: false }
  };

  const state = {
    currency: "USD",
    calcService: "followers",
    calcQty: 5000
  };

  function fmtInt(n) {
    return Math.round(n).toLocaleString("en-US");
  }

  function formatMoney(usdAmount) {
    const cfg = currencies[state.currency];
    const value = usdAmount * cfg.rate;
    const isWhole = Math.abs(value - Math.round(value)) < 0.005;
    const finalNum = isWhole ? fmtInt(value) : value.toFixed(2);
    return cfg.prefix ? `${cfg.symbol}${finalNum}` : `${finalNum} ${cfg.symbol}`;
  }

  function buildWhatsAppUrl(serviceKey, qty, target, note, ref) {
    const svc = services[serviceKey];
    const usdTotal = (qty / 1000) * svc.usdPer1k;
    const usdFormatted = "$" + (Math.abs(usdTotal - Math.round(usdTotal)) < 0.005 ? Math.round(usdTotal) : usdTotal.toFixed(2));
    const lines = [
      "مرحباً، أريد طلب خدمة إنستغرام:",
      ref ? `رقم المرجع: ${ref}` : null,
      `الخدمة: ${svc.label}`,
      `الكمية: ${fmtInt(qty)}`,
      `السعر الإجمالي: ${formatMoney(usdTotal)} (${usdFormatted})`,
      target ? `الحساب/الرابط: ${target}` : null,
      note ? `ملاحظة: ${note}` : null
    ].filter(Boolean);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  function updateCurrencyUI() {
    document.querySelectorAll(".currency-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.currency === state.currency);
    });

    document.querySelectorAll(".price-per-1k").forEach((el) => {
      el.textContent = formatMoney(services[el.dataset.service].usdPer1k);
    });

    document.querySelectorAll(".example-10k").forEach((el) => {
      el.textContent = formatMoney(services[el.dataset.service].usdPer1k * 10);
    });

    const orderSelect = document.getElementById("orderService");
    Array.from(orderSelect.options).forEach((opt) => {
      const svc = services[opt.value];
      opt.textContent = `${svc.label} (${formatMoney(svc.usdPer1k)} / 1,000)`;
    });

    updateCalculator();
    updateOrderTotal();
  }

  function updateCalculator() {
    const svc = services[state.calcService];
    const usdTotal = (state.calcQty / 1000) * svc.usdPer1k;
    const target = document.getElementById("calcHandle").value.trim();

    document.querySelectorAll(".calc-service-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.calcService === state.calcService);
    });

    document.getElementById("qtySlider").value = state.calcQty;
    document.getElementById("qtyDisplay").textContent = fmtInt(state.calcQty);
    document.getElementById("calcServiceLabel").textContent = svc.label;
    document.getElementById("calcQtySummary").textContent = fmtInt(state.calcQty);
    document.getElementById("calcUnitPrice").textContent = formatMoney(svc.usdPer1k);
    document.getElementById("calcTotalPrice").textContent = formatMoney(usdTotal);
    document.getElementById("calcWhatsAppLink").href = buildWhatsAppUrl(
      state.calcService,
      state.calcQty,
      target,
      "",
      ""
    );
  }

  function updateOrderTotal() {
    const key = document.getElementById("orderService").value;
    const qty = Math.max(0, Number(document.getElementById("orderQty").value) || 0);
    document.getElementById("orderTotal").textContent = formatMoney(
      (qty / 1000) * services[key].usdPer1k
    );
  }

  function openOrderModal(serviceKey, initialQty, initialTarget) {
    const modal = document.getElementById("orderModal");
    document.getElementById("orderForm").classList.remove("is-hidden");
    document.getElementById("orderSuccess").classList.add("is-hidden");
    document.getElementById("formError").classList.add("is-hidden");

    document.getElementById("orderService").value = serviceKey || "followers";
    document.getElementById("orderQty").value = initialQty || state.calcQty || 5000;
    if (typeof initialTarget === "string") {
      document.getElementById("igTarget").value = initialTarget;
    }
    updateOrderTotal();
    modal.dataset.open = "true";
    document.getElementById("igTarget").focus();
  }

  function closeOrderModal() {
    document.getElementById("orderModal").dataset.open = "false";
  }

  document.querySelectorAll(".currency-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.currency = btn.dataset.currency;
      updateCurrencyUI();
    });
  });

  document.querySelectorAll(".calc-service-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.calcService = btn.dataset.calcService;
      updateCalculator();
    });
  });

  document.getElementById("qtySlider").addEventListener("input", (e) => {
    state.calcQty = Number(e.target.value);
    updateCalculator();
  });

  document.querySelectorAll(".preset-qty").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.calcQty = Number(btn.dataset.presetQty);
      updateCalculator();
    });
  });

  document.getElementById("calcHandle").addEventListener("input", updateCalculator);

  document.getElementById("calcOpenModalBtn").addEventListener("click", () => {
    openOrderModal(
      state.calcService,
      state.calcQty,
      document.getElementById("calcHandle").value.trim()
    );
  });

  document.querySelectorAll("[data-open-order]").forEach((btn) => {
    btn.addEventListener("click", () => openOrderModal(btn.dataset.openOrder, state.calcQty));
  });

  document.getElementById("orderService").addEventListener("change", updateOrderTotal);
  document.getElementById("orderQty").addEventListener("input", updateOrderTotal);

  document.getElementById("closeModalBtn").addEventListener("click", closeOrderModal);
  document.getElementById("doneModalBtn").addEventListener("click", closeOrderModal);
  document.getElementById("orderModal").addEventListener("click", (e) => {
    if (e.target.id === "orderModal") closeOrderModal();
  });

  document.getElementById("orderForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const serviceKey = document.getElementById("orderService").value;
    const qty = Number(document.getElementById("orderQty").value);
    const target = document.getElementById("igTarget").value.trim();
    const note = document.getElementById("orderNote").value.trim();
    const err = document.getElementById("formError");

    if (!Number.isFinite(qty) || qty < 1000) {
      err.textContent = "الحد الأدنى للطلب هو 1,000 وحدة.";
      err.classList.remove("is-hidden");
      return;
    }

    if (target.length < 3) {
      err.textContent = "يرجى إدخال اسم حساب إنستغرام أو رابط المنشور.";
      err.classList.remove("is-hidden");
      return;
    }

    err.classList.add("is-hidden");
    const ref = `NM-${Math.floor(1000 + Math.random() * 8999)}`;
    const usdTotal = (qty / 1000) * services[serviceKey].usdPer1k;
    document.getElementById("orderRef").textContent = ref;

    const summaryEl = document.getElementById("orderSummaryText");
    summaryEl.innerHTML = "";
    const rows = [
      ["الخدمة:", services[serviceKey].label, false],
      ["الكمية:", fmtInt(qty), true],
      ["الحساب/الرابط:", target, true],
      ["الإجمالي:", formatMoney(usdTotal), false],
      note ? ["ملاحظة:", note, false] : null
    ].filter(Boolean);

    rows.forEach(([label, value, isLtr]) => {
      const line = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = `${label} `;
      const span = document.createElement("span");
      span.textContent = value;
      if (isLtr) span.setAttribute("dir", "ltr");
      line.appendChild(strong);
      line.appendChild(span);
      summaryEl.appendChild(line);
    });

    document.getElementById("modalWhatsAppBtn").href = buildWhatsAppUrl(
      serviceKey,
      qty,
      target,
      note,
      ref
    );
    document.getElementById("orderForm").classList.add("is-hidden");
    document.getElementById("orderSuccess").classList.remove("is-hidden");
  });

  document.querySelectorAll(".accordion-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const item = trigger.closest(".accordion-item");
      item.dataset.open = item.dataset.open === "true" ? "false" : "true";
    });
  });

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");
  mobileMenuBtn.addEventListener("click", () => {
    const isOpen = mobileNav.classList.toggle("is-open");
    mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.querySelectorAll(".mobile-link").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.classList.remove("is-open");
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeOrderModal();
  });

  updateCurrencyUI();
})();
