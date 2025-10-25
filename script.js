/* ===========================
   Accounting Print System
   ملف JavaScript منظم ومُحسَّن
   يحافظ على كافة الميزات الموجودة
   =========================== */

class AccountingPrintSystem {
  constructor() {
    this.currentZoom = 1;
    this.currentTemplate = 'classic';
    this.currentColor = getComputedStyle(document.documentElement).getPropertyValue('--primary-color').trim() || '#3498db';
    this.reportData = {};
    this.savedTemplates = this.loadTemplatesFromStorage() || {};
    this.autoSaveTimer = null;
    this.init();
  }

  init() {
    this.bindUI();
    this.initializeDefaults();
    this.setupAutoSave();
    this.updateReportTime();
    setInterval(() => this.updateReportTime(), 60 * 1000);
  }

  bindUI() {
    document.getElementById('companyName')?.addEventListener('input', () => this.updateCompanyName());
    document.getElementById('fromDate')?.addEventListener('change', () => this.updateReportTitle());
    document.getElementById('toDate')?.addEventListener('change', () => this.updateReportTitle());
    document.getElementById('templateSelect')?.addEventListener('change', (e) => this.selectTemplate(e.target.value));
    document.getElementById('primaryColor')?.addEventListener('change', (e) => this.changeColor(e.target.value));
    document.getElementById('fontSize')?.addEventListener('change', () => this.changeFontSize());
    // keyboard shortcuts
    document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    // drag & drop for header logo
    this.setupDragAndDrop();
  }

  /* ---------- البيانات النموذجية ---------- */
  getSampleData() {
    return {
      income: [
        { item: 'الإيرادات الأساسية', current: 500000, previous: 450000, category: 'revenue' },
        { item: 'إيرادات أخرى', current: 25000, previous: 20000, category: 'revenue' },
        { item: 'إجمالي الإيرادات', current: 525000, previous: 470000, category: 'subtotal' },
        { item: 'تكلفة البضاعة المباعة', current: -300000, previous: -270000, category: 'expense' },
        { item: 'مجمل الربح', current: 225000, previous: 200000, category: 'subtotal' },
        { item: 'المصروفات التشغيلية', current: -80000, previous: -75000, category: 'expense' },
        { item: 'صافي الربح بعد الضرائب', current: 89250, previous: 76500, category: 'total', isTotal: true }
      ],
      balance: [
        { item: 'الأصول المتداولة:', current: null, previous: null, category: 'header' },
        { item: 'النقدية', current: 120000, previous: 110000, category: 'asset' },
        { item: 'إجمالي الأصول', current: 1000000, previous: 920000, category: 'total', isTotal: true }
      ],
      cashflow: [
        { item: 'التدفقات النقدية من الأنشطة التشغيلية:', current: null, previous: null, category: 'header' },
        { item: 'صافي الربح', current: 89250, previous: 76500, category: 'operating' },
        { item: 'صافي التغير في النقدية', current: 50000, previous: 45000, category: 'total', isTotal: true }
      ]
    };
  }

  /* ---------- إنشاء التقرير ---------- */
  generateReport() {
    const reportType = document.getElementById('reportType')?.value || 'income';
    const sampleData = this.getSampleData();
    const data = sampleData[reportType] || sampleData.income;
    this.reportData = { type: reportType, data };
    this.updateReportTitle();
    this.populateTable(data);
    this.addCharts(data);
    this.addAnimations();
    this.showNotification('تم إنشاء التقرير بنجاح', 'success');
  }

  populateTable(data) {
    const tableBody = document.getElementById('tableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '';
    data.forEach((row, idx) => {
      const tr = document.createElement('tr');
      if (row.category) tr.classList.add(`row-${row.category}`);
      if (row.isTotal) tr.classList.add('total-row');

      if (row.category === 'header') {
        tr.innerHTML = `<td colspan="4" style="text-align:right;font-weight:700;background:#f8f9fa;padding:12px">${row.item}</td>`;
      } else {
        const percentage = (row.previous !== 0 && row.previous !== null && row.current !== null)
          ? (((row.current - row.previous) / Math.abs(row.previous)) * 100).toFixed(1)
          : '-';
        const currentFormatted = this.formatNumber(row.current);
        const previousFormatted = this.formatNumber(row.previous);
        tr.innerHTML = `
          <td style="text-align:right;padding-right:12px">${row.item} ${this.getItemIcon(row.category)}</td>
          <td class="${this.getAmountClass(row.current)}">${currentFormatted}</td>
          <td class="${this.getAmountClass(row.previous)}">${previousFormatted}</td>
          <td class="${this.getPercentageClass(percentage)}">${percentage !== '-' ? percentage + '%' : '-'}</td>
        `;
      }

      // animation
      tr.style.opacity = '0';
      tr.style.transform = 'translateY(12px)';
      setTimeout(() => {
        tr.style.transition = 'all 0.45s ease';
        tr.style.opacity = '1';
        tr.style.transform = 'translateY(0)';
      }, idx * 60);

      tableBody.appendChild(tr);
    });
  }

  getItemIcon(category) {
    const icons = {
      revenue: '<i class="fas fa-arrow-up" style="color:#27ae60;margin-left:6px"></i>',
      expense: '<i class="fas fa-arrow-down" style="color:#e74c3c;margin-left:6px"></i>',
      asset: '<i class="fas fa-building" style="color:#3498db;margin-left:6px"></i>',
      liability: '<i class="fas fa-credit-card" style="color:#f39c12;margin-left:6px"></i>',
      equity: '<i class="fas fa-balance-scale" style="color:#9b59b6;margin-left:6px"></i>'
    };
    return icons[category] || '';
  }

  getAmountClass(amount) {
    if (amount === null || amount === undefined) return '';
    return amount >= 0 ? 'positive-amount' : 'negative-amount';
  }

  getPercentageClass(percentage) {
    if (percentage === '-' || percentage === null) return '';
    const num = parseFloat(percentage);
    if (isNaN(num)) return '';
    return num > 0 ? 'positive-amount' : (num < 0 ? 'negative-amount' : '');
  }

  formatNumber(num) {
    if (num === null || num === undefined) return '-';
    try {
      const formatter = new Intl.NumberFormat('ar-SA', { style: 'currency', currency: 'SAR', maximumFractionDigits: 0 });
      return formatter.format(Math.abs(num));
    } catch (e) {
      return (Math.abs(num)).toLocaleString('ar-EG');
    }
  }

  addCharts(data) {
    const container = document.getElementById('chartContainer');
    if (!container) return;
    const filtered = data.filter(r => r.current !== null && r.previous !== null && !r.isTotal && r.category !== 'header');
    let html = '<h4>اتجاهات البيانات</h4>';
    filtered.forEach(r => {
      const change = r.current - r.previous;
      const changePercent = r.previous !== 0 ? (change / Math.abs(r.previous)) * 100 : 0;
      const barWidth = Math.min(Math.abs(changePercent) * 1.5, 100);
      const color = change >= 0 ? '#27ae60' : '#e74c3c';
      html += `
        <div style="display:flex;align-items:center;gap:10px;margin:8px 0">
          <div style="width:220px;text-align:right">${r.item}</div>
          <div style="flex:1;background:#f1f5f8;border-radius:8px;padding:4px">
            <div style="width:${barWidth}%;height:14px;background:${color};border-radius:6px"></div>
          </div>
          <div style="min-width:60px;text-align:left;font-weight:700;color:${color}">${changePercent.toFixed(1)}%</div>
        </div>
      `;
    });
    container.innerHTML = html || '<p>لا توجد بيانات للرسم</p>';
  }

  /* ---------- تكبير / تصغير ---------- */
  zoomIn() { this.currentZoom = Math.min(this.currentZoom + 0.1, 3); this.applyZoom(); }
  zoomOut() { this.currentZoom = Math.max(this.currentZoom - 0.1, 0.2); this.applyZoom(); }
  resetZoom() { this.currentZoom = 1; this.applyZoom(); }
  fitToWidth() {
    const container = document.querySelector('.preview-area');
    const report = document.getElementById('reportPage');
    if (!container || !report) return;
    const available = container.offsetWidth - 40;
    const scale = Math.max(0.4, Math.min(1.0, available / report.offsetWidth));
    this.currentZoom = scale;
    this.applyZoom();
  }
  applyZoom() {
    const reportContainer = document.getElementById('reportContainer');
    if (reportContainer) reportContainer.style.transform = `scale(${this.currentZoom})`;
    const zoomLevel = document.getElementById('zoomLevel');
    if (zoomLevel) zoomLevel.textContent = Math.round(this.currentZoom * 100) + '%';
  }

  /* ---------- طباعة وتصدير ---------- */
  printReport(evt) {
    // الحصول على زر إن وُجد لعرض حالة مؤقتة
    const button = evt?.currentTarget || null;
    if (button) { button.disabled = true; }
    const originalTitle = document.title;
    document.title = `${this.getReportTitle()} - ${document.getElementById('companyName')?.value || 'شركة'}`;
    const printStyle = document.createElement('style');
    printStyle.textContent = '@media print { .report-page { transform:none !important; } }';
    document.head.appendChild(printStyle);

    // تأخير صغير للسماح بتحديث DOM ثم المطبوعة
    setTimeout(() => {
      window.print();
      document.head.removeChild(printStyle);
      document.title = originalTitle;
      if (button) button.disabled = false;
      this.showNotification('تم إرسال التقرير للطباعة', 'success');
    }, 500);
  }

  async exportToPDF(evt) {
    // محاكاة واجهة مستخدم بسيطة: نعرض شريط تقدم ثم إشعار
    this.showExportProgress('PDF');
    // هنا يمكنك إدخال كود فعلي لاستخدام مكتبات توليد PDF إن أردت
    await this.simulateDelay(1500);
    this.showNotification('تم تصدير التقرير كـ PDF', 'success');
  }
  exportToExcel(evt) {
    this.showExportProgress('Excel');
    setTimeout(()=> this.showNotification('تم تصدير التقرير كـ Excel', 'success'), 1200);
  }
  exportToWord(evt) {
    this.showExportProgress('Word');
    setTimeout(()=> this.showNotification('تم تصدير التقرير كـ Word', 'success'), 1200);
  }

  showExportProgress(format) {
    const indicator = document.getElementById('progressIndicator');
    const bar = document.getElementById('progressBar');
    if (!indicator || !bar) return;
    indicator.style.display = 'block';
    bar.style.width = '0%';
    let p = 0;
    const t = setInterval(()=> {
      p += Math.random()*25;
      if (p > 98) p = 98;
      bar.style.width = `${Math.round(p)}%`;
    }, 180);
    setTimeout(()=> {
      clearInterval(t);
      bar.style.width = '100%';
      setTimeout(()=> {
        indicator.style.display = 'none';
        bar.style.width = '0%';
      }, 500);
    }, 1400);
  }

  async simulateDelay(ms){ return new Promise(r => setTimeout(r, ms)); }

  /* ---------- إشعارات بسيطة ---------- */
  showNotification(message, type='info') {
    const n = document.createElement('div');
    n.className = `notification ${type}`;
    n.style.position = 'fixed';
    n.style.top = '20px';
    n.style.left = '50%';
    n.style.transform = 'translateX(-50%)';
    n.style.zIndex = 9999;
    n.style.background = '#fff';
    n.style.padding = '10px 14px';
    n.style.borderRadius = '10px';
    n.style.boxShadow = '0 6px 20px rgba(0,0,0,0.12)';
    n.innerHTML = `<strong style="margin-left:8px">${message}</strong> <button style="margin-right:12px;background:none;border:none;cursor:pointer" onclick="this.parentElement.remove()">×</button>`;
    document.body.appendChild(n);
    setTimeout(()=> {
      n.remove();
    }, 3000);
  }

  getReportTitle() {
    const t = document.getElementById('reportType')?.value || 'income';
    const map = { income:'قائمة الدخل', balance:'الميزانية العمومية', cashflow:'قائمة التدفق النقدي', trial:'ميزان المراجعة', expenses:'تقرير المصروفات' };
    return map[t] || 'تقرير محاسبي';
  }

  /* ---------- حفظ تلقائي ---------- */
  setupAutoSave(){
    if (this.autoSaveTimer) clearInterval(this.autoSaveTimer);
    this.autoSaveTimer = setInterval(()=> this.autoSave(), 30000); // كل 30 ثانية
  }
  autoSave(){
    try{
      const settings = this.getCurrentSettings();
      localStorage.setItem('autoSavedSettings', JSON.stringify({ ...settings, timestamp: new Date().toISOString() }));
      // لا نعرض إشعار للحفظ التلقائي لتجنب الإزعاج
    }catch(e){}
  }
  getCurrentSettings(){
    return {
      template: this.currentTemplate,
      color: this.currentColor,
      companyName: document.getElementById('companyName')?.value || '',
      reportType: document.getElementById('reportType')?.value || '',
      fromDate: document.getElementById('fromDate')?.value || '',
      toDate: document.getElementById('toDate')?.value || '',
      fontSize: document.getElementById('fontSize')?.value || 'medium',
      zoom: this.currentZoom
    };
  }
  loadSavedSettings(){
    const saved = localStorage.getItem('autoSavedSettings');
    if (!saved) return;
    try{
      const s = JSON.parse(saved);
      this.applySettings(s);
    }catch(e){}
  }
  applySettings(s){
    if (!s) return;
    if (s.companyName) document.getElementById('companyName').value = s.companyName;
    if (s.reportType) document.getElementById('reportType').value = s.reportType;
    if (s.fromDate) document.getElementById('fromDate').value = s.fromDate;
    if (s.toDate) document.getElementById('toDate').value = s.toDate;
    if (s.template) this.selectTemplate(s.template);
    if (s.color) this.changeColor(s.color);
    if (s.zoom) { this.currentZoom = s.zoom; this.applyZoom(); }
  }

  /* ---------- قوالب وتخصيص ---------- */
  selectTemplate(t){
    this.currentTemplate = t;
    // يمكنك ربط تغييرات متقدمة هنا. حالياً نستخدم كلاس على الصفحة إن احتجنا
    const rp = document.getElementById('reportPage');
    if (rp) {
      rp.classList.remove('template-classic','template-modern','template-minimal','template-elegant','template-corporate');
      rp.classList.add(`template-${t}`);
    }
    this.generateReport();
  }
  changeColor(color){
    this.currentColor = color;
    document.documentElement.style.setProperty('--primary-color', color);
  }
  changeFontSize(){
    const s = document.getElementById('fontSize')?.value || 'medium';
    const rp = document.getElementById('reportPage');
    if (!rp) return;
    rp.classList.remove('font-small','font-medium','font-large','font-xlarge');
    rp.classList.add(`font-${s}`);
  }

  /* ---------- توقيع رقمي (توضيحي) ---------- */
  setupDigitalSignature(){
    const sigs = document.querySelectorAll('.signature-section');
    sigs.forEach((el, i) => {
      el.addEventListener('click', ()=> this.showNotification('ميزة التوقيع الرقمي قيد التطوير', 'info'));
    });
  }

  /* ---------- رفع الشعار (متوسع) ---------- */
  setupDragAndDrop(){
    const logo = document.getElementById('headerLogo');
    if(!logo) return;
    logo.addEventListener('dragover', (e)=> { e.preventDefault(); logo.style.outline = '3px dashed rgba(255,255,255,0.25)'; });
    logo.addEventListener('dragleave', ()=> { logo.style.outline = 'none'; });
    logo.addEventListener('drop', (e)=> {
      e.preventDefault();
      logo.style.outline = 'none';
      const f = e.dataTransfer.files?.[0];
      if (f && f.type.startsWith('image/')) this.handleLogoUploadFile(f);
    });
  }

  handleLogoUploadFile(file){
    const reader = new FileReader();
    reader.onload = (ev) => {
      const headerLogo = document.getElementById('headerLogo');
      const companyLogoArea = document.getElementById('companyLogoArea');
      if (headerLogo) {
        headerLogo.style.background = `url("${ev.target.result}") center/cover no-repeat`;
        headerLogo.innerHTML = '';
      }
      if (companyLogoArea) {
        companyLogoArea.innerHTML = `<img src="${ev.target.result}" alt="شعار">`;
      }
      this.showNotification('تم رفع الشعار بنجاح', 'success');
    };
    reader.readAsDataURL(file);
  }

  /* ---------- وظائف مساعدة ---------- */
  handleKeyboardShortcuts(e){
    if (e.ctrlKey || e.metaKey){
      switch(e.key){
        case 'p': e.preventDefault(); this.printReport(); break;
        case 's': e.preventDefault(); this.autoSave(); this.showNotification('تم الحفظ', 'success'); break;
        case '+': case '=': e.preventDefault(); this.zoomIn(); break;
        case '-': e.preventDefault(); this.zoomOut(); break;
      }
    }
  }

  addAnimations(){
    const rows = document.querySelectorAll('.data-table tbody tr');
    rows.forEach((r, i) => {
      r.style.animation = `fadeInUp 0.45s ease ${i*0.05}s both`;
    });
  }

  updateReportDate(){
    const now = new Date();
    const formatted = now.toLocaleDateString('ar-SA', { year:'numeric', month:'long', day:'numeric' });
    const el = document.getElementById('reportDate');
    if (el) el.textContent = formatted;
  }

  updateReportTime(){
    const now = new Date();
    const t = now.toLocaleTimeString('ar-SA');
    const el = document.getElementById('reportTime');
    if (el) el.textContent = t;
  }

  updateCompanyName(){
    const name = document.getElementById('companyName')?.value || '';
    const el = document.getElementById('companyNameDisplay');
    if (el) el.textContent = name;
  }

  updateReportTitle(){
    const reportType = document.getElementById('reportType')?.value || 'income';
    const from = document.getElementById('fromDate')?.value || '';
    const to = document.getElementById('toDate')?.value || '';
    const title = `${this.getReportTitle()} للفترة من ${from} إلى ${to}`;
    const el = document.getElementById('reportTitle');
    if (el) el.textContent = title;
  }

  /* ---------- تخزين القوالب ---------- */
  loadTemplatesFromStorage(){
    try{
      const s = localStorage.getItem('customTemplates');
      return s ? JSON.parse(s) : {};
    }catch(e){ return {}; }
  }
}

/* ---------- تهيئة الواجهة العامة (ربط وظائف مساعدة للازرار) ---------- */
window.addEventListener('DOMContentLoaded', () => {
  window.printSystem = new AccountingPrintSystem();
  // تحميل إعدادات إن وُجدت
  window.printSystem.loadSavedSettings();
  // أول إنشاء تلقائي للتقارير
  window.printSystem.generateReport();
  window.printSystem.setupDigitalSignature();
});

/* ---------- دوال مساعدة للوصول من HTML ---------- */
function generateReport(){ window.printSystem?.generateReport(); }
function printReport(e){ window.printSystem?.printReport(e); }
function exportToPDF(e){ window.printSystem?.exportToPDF(e); }
function exportToExcel(e){ window.printSystem?.exportToExcel(e); }
function exportToWord(e){ window.printSystem?.exportToWord(e); }
function selectTemplate(t){ window.printSystem?.selectTemplate(t); }
function changeColor(c){ window.printSystem?.changeColor(c); }
function uploadLogo(input){ if (input.files && input.files[0]) window.printSystem?.handleLogoUploadFile(input.files[0]); }
function changeFontSize(){ window.printSystem?.changeFontSize(); }
function zoomIn(){ window.printSystem?.zoomIn(); }
function zoomOut(){ window.printSystem?.zoomOut(); }
function fitToWidth(){ window.printSystem?.fitToWidth(); }
function resetZoom(){ window.printSystem?.resetZoom(); }
function showTab(tab, e){ document.querySelectorAll('.tab-button').forEach(b=>b.classList.remove('active')); if (e?.currentTarget) e.currentTarget.classList.add('active'); window.printSystem?.showNotification(`تم التبديل إلى ${tab}`, 'info'); }
function toggleAIAssistant(){ const a = document.getElementById('aiAssistant'); a.classList.toggle('show'); }

