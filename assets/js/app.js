function byId(id){ return document.getElementById(id); }
function esc(s){ return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

function getCategory(catId){
  return SITE_DATA.categories.find(c => c.id === catId);
}
function getDisease(did){
  return SITE_DATA.diseases.find(d => d.id === did);
}
function listDiseasesByCategory(catId){
  return SITE_DATA.diseases.filter(d => d.categoryId === catId);
}
function uniqueModes(){
  const s = new Set();
  SITE_DATA.diseases.forEach(d => (d.modeTags || []).forEach(t => s.add(t)));
  return Array.from(s).sort((a,b)=>a.localeCompare(b,'zh-CN'));
}

function pill(text){ return `<span class="pill">${esc(text)}</span>`; }
function pills(arr){ return `<div class="pills">${(arr||[]).map(pill).join("")}</div>`; }

function renderCategoryCards(el){
  if(!el) return;
  el.innerHTML = SITE_DATA.categories.map(c => {
    const dotClass = c.color === "brand2" ? "dot dot--g" : "dot";
    return `
      <a class="card" href="categories.html#${esc(c.id)}">
        <div class="badge"><span class="${dotClass}"></span><span>${esc(c.name)}</span></div>
        <h3 class="h3" style="margin-top:10px">${esc(c.name)}</h3>
        <p class="muted small">${esc(c.intro)}</p>
        <div style="margin-top:10px">${pills(c.modes)}</div>
      </a>
    `;
  }).join("");
}

function diseaseLink(d){
  return `disease.html?id=${encodeURIComponent(d.id)}`;
}

function renderDiseaseList(diseases){
  return diseases.map(d => {
    const cat = getCategory(d.categoryId);
    const dotClass = (cat && cat.color === "brand2") ? "dot dot--g" : "dot";
    return `
      <a class="result" href="${diseaseLink(d)}">
        <div class="result__title">${esc(d.name)}</div>
        <div class="result__meta">
          <span class="badge"><span class="${dotClass}"></span><span>${esc(cat ? cat.name : "")}</span></span>
          <span class="muted"> · </span>
          <span class="muted">${esc(d.tagline || "")}</span>
        </div>
        <div style="margin-top:8px">${pills(d.modeTags)}</div>
      </a>
    `;
  }).join("");
}

function bindGlobalSearch(inputEl, resultsEl){
  if(!inputEl || !resultsEl) return;
  const all = SITE_DATA.diseases;

  function render(q){
    const query = (q||"").trim().toLowerCase();
    if(!query){
      resultsEl.innerHTML = `<div class="muted small">输入关键词开始搜索。</div>`;
      return;
    }
    const hits = all
      .filter(d => d.name.toLowerCase().includes(query))
      .slice(0, 8);

    if(hits.length === 0){
      resultsEl.innerHTML = `<div class="muted small">没有匹配结果，试试“结核/流感/登革热”。</div>`;
      return;
    }
    resultsEl.innerHTML = renderDiseaseList(hits);
  }

  inputEl.addEventListener("input", e => render(e.target.value));
  render("");
}

function initCategoryPage({elSections, elCategory, elMode, elQuery}){
  if(!elSections || !elCategory || !elMode || !elQuery) return;

  // 填充下拉
  elCategory.innerHTML = [
    `<option value="all">全部分类</option>`,
    ...SITE_DATA.categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
  ].join("");

  const modes = uniqueModes();
  elMode.innerHTML = [
    `<option value="all">全部</option>`,
    ...modes.map(m => `<option value="${esc(m)}">${esc(m)}</option>`)
  ].join("");

  // hash 默认选中分类
  const hash = (location.hash || "").replace("#","").trim();
  if(hash && SITE_DATA.categories.some(c => c.id === hash)){
    elCategory.value = hash;
  }

  function apply(){
    const cat = elCategory.value;
    const mode = elMode.value;
    const q = elQuery.value.trim().toLowerCase();

    // 生成分类块（内部疾病列表可被筛选）
    const cats = (cat === "all") ? SITE_DATA.categories : SITE_DATA.categories.filter(c => c.id === cat);
    elSections.innerHTML = cats.map(c => {
      const dotClass = c.color === "brand2" ? "dot dot--g" : "dot";
      const allInCat = listDiseasesByCategory(c.id);
      const filtered = allInCat.filter(d => {
        const okMode = (mode === "all") ? true : (d.modeTags || []).includes(mode);
        const okQ = !q ? true : d.name.toLowerCase().includes(q);
        return okMode && okQ;
      });

      return `
        <section class="card" id="${esc(c.id)}">
          <div class="badge"><span class="${dotClass}"></span><span>${esc(c.name)}</span></div>
          <p class="muted small" style="margin-top:10px">${esc(c.intro)}</p>
          <div style="margin-top:10px">${pills(c.modes)}</div>

          <div style="margin-top:14px">
            <h3 class="h3">包含疾病（${filtered.length}/${allInCat.length}）</h3>
            ${filtered.length ? `<div class="search__results">${renderDiseaseList(filtered)}</div>`
                              : `<div class="muted small">当前筛选条件下无匹配疾病。</div>`}
          </div>
        </section>
      `;
    }).join("");
  }

  elCategory.addEventListener("change", apply);
  elMode.addEventListener("change", apply);
  elQuery.addEventListener("input", apply);
  apply();
}

function renderDiseasePage({elHeader, elBasics, elHowTo, elPrevention, elAfterExposure, elMyths, elMore}){
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const d = getDisease(id);

  if(!d){
    document.title = "未找到疾病 - 流行病科普小站";
    if(elHeader) elHeader.innerHTML = `<h1 class="disease-title">未找到该疾病</h1><p class="disease-sub">请从“分类与疾病”页面进入。</p>`;
    return;
  }

  const cat = getCategory(d.categoryId);
  document.title = `${d.name} - 流行病科普小站`;

  const dotClass = (cat && cat.color === "brand2") ? "dot dot--g" : "dot";

  elHeader.innerHTML = `
    <div>
      <h1 class="disease-title">${esc(d.name)}</h1>
      <p class="disease-sub">${esc(d.tagline || "")}</p>
      <div style="margin-top:10px" class="badge"><span class="${dotClass}"></span><span>${esc(cat ? cat.name : "")}</span></div>
    </div>
    <div>
      ${pills(d.modeTags)}
      <div style="margin-top:10px">
        <a class="btn" href="categories.html#${encodeURIComponent(d.categoryId)}">返回该分类</a>
        <a class="btn btn--primary" href="categories.html">浏览更多疾病</a>
      </div>
    </div>
  `;

  elBasics.innerHTML = `
    <h2 class="h2">基本信息</h2>
    <div class="kv">
      <div class="k">病原/性质</div><div class="v">${esc(d.basics?.agent || "—")}</div>
      <div class="k">潜伏期</div><div class="v">${esc(d.basics?.incubation || "—")}</div>
      <div class="k">传染期/传播特点</div><div class="v">${esc(d.basics?.infectiousPeriod || "—")}</div>
      <div class="k">常见场景</div><div class="v">${esc(d.basics?.typicalSettings || "—")}</div>
    </div>
    <div style="margin-top:12px">
      <h3 class="h3">谁更需要注意？</h3>
      <div>${pills(d.whoAtRisk)}</div>
    </div>
  `;

  elHowTo.innerHTML = `
    <h2 class="h2">主要特征与危险信号</h2>
    <h3 class="h3">常见症状</h3>
    <ul class="ul">${(d.symptoms?.common || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>

    <h3 class="h3" style="margin-top:12px">危险信号（出现请尽快就医）</h3>
    <ul class="ul">${(d.symptoms?.warning || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>

    <h3 class="h3" style="margin-top:12px">可能并发症</h3>
    <ul class="ul">${(d.symptoms?.complications || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>

    <h3 class="h3" style="margin-top:12px">何时就医</h3>
    <ul class="ul">${(d.whenToSeeDoctor || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
  `;

  elPrevention.innerHTML = `
    <h2 class="h2">预防措施</h2>
    <ul class="ul">${(d.prevention || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
  `;

  elAfterExposure.innerHTML = `
    <h2 class="h2">暴露后怎么做</h2>
    <ul class="ul">${(d.afterExposure || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
    ${(!d.afterExposure || d.afterExposure.length === 0) ? `<div class="muted small">此类疾病不涉及“暴露后处理”。</div>` : ""}
  `;

  elMyths.innerHTML = `
    <h2 class="h2">误区澄清</h2>
    ${(d.myths || []).length
      ? (d.myths || []).map(m => `
        <div style="margin-top:10px">
          <div class="badge"><span class="dot"></span><span>误区</span></div>
          <div style="margin-top:6px"><strong>${esc(m.q)}</strong></div>
          <div class="muted small" style="margin-top:6px">${esc(m.a)}</div>
        </div>
      `).join("")
      : `<div class="muted small">暂无常见误区条目，你可以在 data.js 中补充。</div>`
    }
  `;

  elMore.innerHTML = `
    <h2 class="h2">居家照护与隔离要点（如适用）</h2>
    <div class="grid grid--2">
      <div class="card" style="box-shadow:none">
        <h3 class="h3">居家照护</h3>
        ${ (d.more?.homeCare || []).length
          ? `<ul class="ul">${d.more.homeCare.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`
          : `<div class="muted small">—</div>`
        }
      </div>
      <div class="card" style="box-shadow:none">
        <h3 class="h3">隔离与减少传播</h3>
        ${ (d.more?.isolation || []).length
          ? `<ul class="ul">${d.more.isolation.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`
          : `<div class="muted small">不适用或以当地公共卫生建议为准。</div>`
        }
      </div>
    </div>
  `;
}
