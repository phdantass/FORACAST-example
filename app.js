(function () {
  const categories = ["Revenda", "Integração", "Cliente Estratégico", "Serviços"];
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const fullMonths = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const categoryFactors = [1.12, 0.94, 1.28, 0.72];
  const yearFilter = document.getElementById("year-filter");
  const categoryFilter = document.getElementById("category-filter");
  const workbookInput = document.getElementById("workbook-input");
  let forecast = createSampleData();
  let toastTimer;

  function createSampleData() {
    const data = [];
    for (const year of [2026, 2027]) {
      for (let month = 1; month <= 12; month += 1) {
        categories.forEach((category, index) => {
          const seasonal = 1 + ((month * 7 + index * 3) % 9) / 30;
          const base = (39000 + month * 4300 + index * 5800) * categoryFactors[index] * seasonal;
          const committed = Math.round(base / 100) * 100;
          const realized = Math.round(committed * (0.73 + ((month + index) % 5) * 0.045) / 100) * 100;
          data.push({
            year,
            month,
            category,
            pipeline: Math.round(committed * (1.22 + ((month + index) % 4) * 0.08) / 100) * 100,
            committed: year === 2027 ? Math.round(committed * 1.08) : committed,
            realized: year === 2027 ? 0 : realized,
          });
        });
      }
    }
    return data;
  }

  function money(value) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    }).format(value || 0);
  }

  function getVisibleData() {
    const year = Number(yearFilter.value);
    const category = categoryFilter.value;
    return forecast.filter((item) => item.year === year && (category === "all" || item.category === category));
  }

  function sum(items, field) {
    return items.reduce((total, item) => total + item[field], 0);
  }

  function render() {
    const selected = getVisibleData();
    const totalPipeline = sum(selected, "pipeline");
    const totalCommitted = sum(selected, "committed");
    const totalRealized = sum(selected, "realized");

    document.getElementById("metric-pipeline").textContent = money(totalPipeline);
    document.getElementById("metric-committed").textContent = money(totalCommitted);
    document.getElementById("metric-realized").textContent = money(totalRealized);
    document.getElementById("metric-sla").textContent = totalCommitted
      ? `${(totalRealized / totalCommitted * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`
      : "—";
    document.getElementById("table-caption").textContent = categoryFilter.value === "all"
      ? "Valores por frente de atuação"
      : `Valores da frente ${categoryFilter.value}`;
    renderChart(selected);
    renderTable(selected);
  }

  function renderChart(items) {
    const chart = document.getElementById("monthly-chart");
    const monthTotals = Array.from({ length: 12 }, (_, index) => {
      const monthData = items.filter((item) => item.month === index + 1);
      return {
        pipeline: sum(monthData, "pipeline"),
        committed: sum(monthData, "committed"),
        realized: sum(monthData, "realized"),
      };
    });
    const maximum = Math.max(...monthTotals.flatMap((item) => [item.pipeline, item.committed, item.realized]), 1);
    chart.replaceChildren();
    monthTotals.forEach((totals, index) => {
      const column = document.createElement("div");
      column.className = "month-column";
      const bars = document.createElement("div");
      bars.className = "bar-area";
      [["pipeline", totals.pipeline], ["committed", totals.committed], ["realized", totals.realized]].forEach(([name, value]) => {
        const bar = document.createElement("span");
        bar.className = `bar ${name}`;
        bar.style.height = `${Math.max(value ? 2 : 0, value / maximum * 100)}%`;
        bar.title = `${months[index]} · ${name === "pipeline" ? "Carteira" : name === "committed" ? "Firmado" : "Realizado"}: ${money(value)}`;
        bars.append(bar);
      });
      const label = document.createElement("span");
      label.className = "month-label";
      label.textContent = months[index];
      column.append(bars, label);
      chart.append(column);
    });
  }

  function renderTable(items) {
    const rows = document.getElementById("forecast-rows");
    const totals = document.getElementById("forecast-totals");
    const visibleCategories = categoryFilter.value === "all" ? categories : [categoryFilter.value];
    const fragments = document.createDocumentFragment();
    const year = Number(yearFilter.value);

    for (let month = 1; month <= 12; month += 1) {
      visibleCategories.forEach((category, categoryIndex) => {
        const record = items.find((item) => item.month === month && item.category === category);
        const row = document.createElement("tr");
        if (categoryIndex === 0) {
          const monthCell = document.createElement("td");
          monthCell.className = "month-cell";
          monthCell.rowSpan = visibleCategories.length;
          monthCell.textContent = fullMonths[month - 1];
          row.append(monthCell);
        }
        const categoryCell = document.createElement("td");
        categoryCell.className = "front-cell";
        categoryCell.textContent = category;
        row.append(categoryCell);
        ["pipeline", "committed", "realized"].forEach((field) => {
          const cell = document.createElement("td");
          cell.textContent = money(record ? record[field] : 0);
          row.append(cell);
        });
        const slaCell = document.createElement("td");
        const rate = record && record.committed ? record.realized / record.committed * 100 : 0;
        const badge = document.createElement("span");
        badge.className = `sla-badge${rate < 70 ? " low" : ""}`;
        badge.textContent = record && record.committed ? `${rate.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%` : "—";
        slaCell.append(badge);
        row.append(slaCell);
        fragments.append(row);
      });
    }
    rows.replaceChildren(fragments);
    totals.replaceChildren();
    const totalRow = document.createElement("tr");
    totalRow.className = "total-row";
    const totalLabel = document.createElement("td");
    totalLabel.colSpan = 2;
    totalLabel.textContent = `TOTAL ${year}`;
    totalRow.append(totalLabel);
    const pipelineTotal = sum(items, "pipeline");
    const committedTotal = sum(items, "committed");
    const realizedTotal = sum(items, "realized");
    [pipelineTotal, committedTotal, realizedTotal].forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = money(value);
      totalRow.append(cell);
    });
    const slaTotal = document.createElement("td");
    const totalRate = committedTotal ? realizedTotal / committedTotal * 100 : 0;
    slaTotal.textContent = committedTotal ? `${totalRate.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—";
    totalRow.append(slaTotal);
    totals.append(totalRow);
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 4500);
  }

  function normalizeHeader(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  }

  function findColumn(headers, aliases) {
    return headers.findIndex((header) => aliases.includes(normalizeHeader(header)));
  }

  function parseAmount(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    const normalized = String(value || "").replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function parseDate(value, XLSX) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return { year: value.getFullYear(), month: value.getMonth() + 1 };
    }
    if (typeof value === "number" && XLSX.SSF && XLSX.SSF.parse_date_code) {
      const date = XLSX.SSF.parse_date_code(value);
      if (date && date.y && date.m) return { year: date.y, month: date.m };
    }
    const text = String(value || "").trim();
    const isoMatch = text.match(/^(\d{4})[-/](\d{1,2})/);
    if (isoMatch) return { year: Number(isoMatch[1]), month: Number(isoMatch[2]) };
    const localMatch = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (localMatch) return { year: Number(localMatch[3]), month: Number(localMatch[2]) };
    const monthYearMatch = text.match(/^(\d{1,2})[/-](\d{4})$/);
    if (monthYearMatch) return { year: Number(monthYearMatch[2]), month: Number(monthYearMatch[1]) };
    return null;
  }

  function parseWorkbook(workbook, XLSX) {
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) throw new Error("A planilha não contém abas.");
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: true });
    if (!rows.length) throw new Error("A primeira aba não contém registros.");
    const headers = Object.keys(rows[0]);
    const dateColumn = findColumn(headers, ["data", "mes", "month", "date", "periodo"]);
    const categoryColumn = findColumn(headers, ["frente", "categoria", "segmento", "category"]);
    const pipelineColumn = findColumn(headers, ["carteira", "pedidos abertos", "pipeline"]);
    const committedColumn = findColumn(headers, ["firmado", "comprometido", "committed"]);
    const realizedColumn = findColumn(headers, ["realizado", "efetivado", "realized"]);
    if ([dateColumn, categoryColumn, pipelineColumn, committedColumn, realizedColumn].some((column) => column < 0)) {
      throw new Error("Confira as colunas obrigatórias: Data, Frente, Carteira, Firmado e Realizado.");
    }

    const grouped = new Map();
    rows.forEach((row) => {
      const date = parseDate(row[headers[dateColumn]], XLSX);
      const category = categories.find((name) => normalizeHeader(name) === normalizeHeader(row[headers[categoryColumn]]));
      if (!date || date.month < 1 || date.month > 12 || ![2026, 2027].includes(date.year) || !category) return;
      const key = `${date.year}-${date.month}-${category}`;
      const current = grouped.get(key) || { year: date.year, month: date.month, category, pipeline: 0, committed: 0, realized: 0 };
      current.pipeline += parseAmount(row[headers[pipelineColumn]]);
      current.committed += parseAmount(row[headers[committedColumn]]);
      current.realized += parseAmount(row[headers[realizedColumn]]);
      grouped.set(key, current);
    });
    if (!grouped.size) throw new Error("Nenhuma linha válida encontrada para 2026 ou 2027.");
    return Array.from(grouped.values());
  }

  yearFilter.addEventListener("change", render);
  categoryFilter.addEventListener("change", render);
  document.getElementById("print-button").addEventListener("click", () => window.print());
  document.getElementById("refresh-button").addEventListener("click", () => {
    if (!window.XLSX) {
      showToast("Não foi possível carregar o leitor de Excel. Verifique sua conexão e tente novamente.");
      return;
    }
    workbookInput.click();
  });
  workbookInput.addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const workbook = window.XLSX.read(buffer, { type: "array", cellDates: true });
      forecast = parseWorkbook(workbook, window.XLSX);
      const availableYears = [...new Set(forecast.map((item) => item.year))].sort();
      yearFilter.value = String(availableYears.includes(Number(yearFilter.value)) ? Number(yearFilter.value) : availableYears[0]);
      document.getElementById("updated-label").textContent = `Atualizado: ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
      render();
      showToast(`${forecast.length} combinações mensais importadas com sucesso.`);
    } catch (error) {
      showToast(error.message || "Não foi possível ler essa planilha Excel.");
    } finally {
      workbookInput.value = "";
    }
  });

  render();
})();
