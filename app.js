// ===== PERIODIC TABLE PUZZLE – DRAG & DROP =====
(function () {
  'use strict';

  const grid = document.getElementById('periodic-table');
  const legendEl = document.getElementById('legend');
  const trayEl = document.getElementById('tray-elements');
  const traySearch = document.getElementById('tray-search');
  const modalOverlay = document.getElementById('modal-overlay');
  const modalContent = document.getElementById('modal-content');
  const modalClose = document.getElementById('modal-close');
  const successOverlay = document.getElementById('success-overlay');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const btnReset = document.getElementById('btn-reset');
  const placedCountEl = document.getElementById('placed-count');
  const accuracyEl = document.getElementById('accuracy');

  let placedCount = 0;
  let totalAttempts = 0;
  let correctAttempts = 0;

  // Track which slots are filled: key = "row-col", value = atomic number
  const filledSlots = {};

  // ===== BUILD LEGEND =====
  function buildLegend() {
    Object.entries(CATEGORIES).forEach(([key, val]) => {
      const item = document.createElement('div');
      item.className = 'legend-item';
      item.innerHTML = `<span class="legend-swatch" style="background:${val.color}"></span>${val.label}`;
      legendEl.appendChild(item);
    });
  }

  // ===== BUILD EMPTY GRID =====
  function buildGrid() {
    grid.innerHTML = '';
    const posMap = {};
    ELEMENTS.forEach(el => {
      posMap[`${el.row}-${el.col}`] = el;
    });

    const totalRows = [1,2,3,4,5,6,7,'sep',8,9];

    totalRows.forEach(row => {
      if (row === 'sep') {
        const sep = document.createElement('div');
        sep.className = 'separator-row';
        grid.appendChild(sep);
        return;
      }

      for (let col = 1; col <= 18; col++) {
        const el = posMap[`${row}-${col}`];

        if (el) {
          // Create a drop-target slot
          const slot = document.createElement('div');
          slot.className = 'slot';
          slot.dataset.row = row;
          slot.dataset.col = col;
          slot.dataset.z = el.z;

          // Hint: show the atomic number faintly
          const hint = document.createElement('span');
          hint.className = 'slot-hint';
          hint.textContent = el.z;
          slot.appendChild(hint);

          // Drag & Drop events
          slot.addEventListener('dragover', handleDragOver);
          slot.addEventListener('dragenter', handleDragEnter);
          slot.addEventListener('dragleave', handleDragLeave);
          slot.addEventListener('drop', handleDrop);

          grid.appendChild(slot);
        } else {
          // Empty cells (non-element positions)
          if (row === 6 && col === 3) {
            const gap = document.createElement('div');
            gap.className = 'gap-label';
            gap.textContent = '57–71';
            grid.appendChild(gap);
          } else if (row === 7 && col === 3) {
            const gap = document.createElement('div');
            gap.className = 'gap-label';
            gap.textContent = '89–103';
            grid.appendChild(gap);
          } else {
            const empty = document.createElement('div');
            grid.appendChild(empty);
          }
        }
      }
    });
  }

  // ===== BUILD TRAY =====
  function buildTray() {
    trayEl.innerHTML = '';

    // Shuffle elements for more challenge
    const shuffled = [...ELEMENTS].sort(() => Math.random() - 0.5);

    shuffled.forEach(el => {
      const tile = document.createElement('div');
      tile.className = `tray-element cat-${el.category}`;
      tile.id = `tray-el-${el.z}`;
      tile.draggable = true;
      tile.dataset.z = el.z;
      tile.innerHTML = `
        <span class="el-number">${el.z}</span>
        <span class="el-symbol">${el.symbol}</span>
        <span class="el-name">${el.name}</span>
      `;

      tile.addEventListener('dragstart', handleDragStart);
      tile.addEventListener('dragend', handleDragEnd);

      trayEl.appendChild(tile);
    });
  }

  // ===== DRAG & DROP HANDLERS =====
  let draggedZ = null;

  function handleDragStart(e) {
    draggedZ = parseInt(this.dataset.z);
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.z);

    // Create a nicer drag image
    const clone = this.cloneNode(true);
    clone.style.position = 'absolute';
    clone.style.top = '-1000px';
    clone.classList.remove('dragging');
    document.body.appendChild(clone);
    e.dataTransfer.setDragImage(clone, clone.offsetWidth / 2, clone.offsetHeight / 2);
    setTimeout(() => clone.remove(), 0);
  }

  function handleDragEnd() {
    this.classList.remove('dragging');
    draggedZ = null;
    // Remove all drag-over classes
    grid.querySelectorAll('.drag-over, .drag-over-wrong').forEach(s => {
      s.classList.remove('drag-over', 'drag-over-wrong');
    });
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function handleDragEnter(e) {
    e.preventDefault();
    const slot = e.currentTarget;
    if (slot.classList.contains('filled')) return;

    const targetZ = parseInt(slot.dataset.z);
    if (draggedZ === targetZ) {
      slot.classList.add('drag-over');
      slot.classList.remove('drag-over-wrong');
    } else {
      slot.classList.add('drag-over-wrong');
      slot.classList.remove('drag-over');
    }
  }

  function handleDragLeave(e) {
    const slot = e.currentTarget;
    // Only remove if we're actually leaving the slot (not entering a child)
    if (!slot.contains(e.relatedTarget)) {
      slot.classList.remove('drag-over', 'drag-over-wrong');
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    const slot = e.currentTarget;
    slot.classList.remove('drag-over', 'drag-over-wrong');

    if (slot.classList.contains('filled')) return;

    const droppedZ = parseInt(e.dataTransfer.getData('text/plain'));
    const targetZ = parseInt(slot.dataset.z);

    totalAttempts++;

    if (droppedZ === targetZ) {
      // Correct placement!
      correctAttempts++;
      placeElement(slot, droppedZ);
    } else {
      // Wrong placement – shake animation
      slot.classList.add('wrong-shake');
      setTimeout(() => slot.classList.remove('wrong-shake'), 500);
    }

    updateStats();
  }

  // ===== PLACE ELEMENT IN SLOT =====
  function placeElement(slot, z) {
    const el = ELEMENTS.find(e => e.z === z);
    if (!el) return;

    slot.classList.add('filled', 'correct-glow');
    setTimeout(() => slot.classList.remove('correct-glow'), 700);

    const placed = document.createElement('div');
    placed.className = `element-placed cat-${el.category}`;
    placed.innerHTML = `
      <span class="el-number">${el.z}</span>
      <span class="el-symbol">${el.symbol}</span>
      <span class="el-name">${el.name}</span>
      <span class="el-mass">${el.mass}</span>
    `;
    placed.addEventListener('click', () => openModal(el));
    slot.appendChild(placed);

    // Remove from tray
    const trayTile = document.getElementById(`tray-el-${z}`);
    if (trayTile) {
      trayTile.style.transition = 'all 0.3s';
      trayTile.style.transform = 'scale(0)';
      trayTile.style.opacity = '0';
      setTimeout(() => trayTile.remove(), 300);
    }

    filledSlots[`${el.row}-${el.col}`] = z;
    placedCount++;
    updateStats();

    // Check for completion
    if (placedCount >= ELEMENTS.length) {
      setTimeout(() => showSuccess(), 500);
    }
  }

  // ===== UPDATE STATS =====
  function updateStats() {
    placedCountEl.textContent = placedCount;
    const accuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 100;
    accuracyEl.textContent = accuracy + '%';
  }

  // ===== SHOW SUCCESS =====
  function showSuccess() {
    successOverlay.classList.add('active');
  }

  // ===== TRAY SEARCH =====
  traySearch.addEventListener('input', () => {
    const query = traySearch.value.trim().toLowerCase();
    trayEl.querySelectorAll('.tray-element').forEach(tile => {
      const z = parseInt(tile.dataset.z);
      const el = ELEMENTS.find(e => e.z === z);
      if (!el) return;

      const match = !query ||
        el.name.toLowerCase().includes(query) ||
        el.symbol.toLowerCase().includes(query) ||
        String(el.z).includes(query);

      tile.classList.toggle('hidden', !match);
    });
  });

  // ===== RESET =====
  function resetPuzzle() {
    placedCount = 0;
    totalAttempts = 0;
    correctAttempts = 0;
    Object.keys(filledSlots).forEach(k => delete filledSlots[k]);
    successOverlay.classList.remove('active');
    traySearch.value = '';
    buildGrid();
    buildTray();
    updateStats();
  }

  btnReset.addEventListener('click', resetPuzzle);
  btnPlayAgain.addEventListener('click', resetPuzzle);

  // ===== OPEN MODAL =====
  function openModal(el) {
    const cat = CATEGORIES[el.category];
    const catColor = cat ? cat.color : '#8c96aa';
    const catLabel = cat ? cat.label : 'Unknown';

    const densityStr = el.density !== null ? `${el.density} g/cm³` : '—';
    const discoveredStr = el.discovered < 0 ? `~${Math.abs(el.discovered)} BC` : el.discovered;

    const formatTemp = (c) => {
      if (c === null || c === undefined) return '—';
      return `${c.toFixed(1)} °C`;
    };

    modalContent.innerHTML = `
      <div class="modal-header">
        <div class="modal-symbol-box cat-${el.category}">
          <span class="modal-number">${el.z}</span>
          <span class="modal-symbol">${el.symbol}</span>
        </div>
        <div class="modal-title-group">
          <div class="modal-name">${el.name}</div>
          <div class="modal-category" style="color:${catColor}">${catLabel}</div>
        </div>
      </div>
      <p class="modal-summary">${el.summary}</p>
      <div class="modal-props">
        <div class="modal-prop">
          <div class="modal-prop-label">Atomic Mass</div>
          <div class="modal-prop-value">${el.mass}</div>
        </div>
        <div class="modal-prop">
          <div class="modal-prop-label">Phase</div>
          <div class="modal-prop-value">${el.phase}</div>
        </div>
        <div class="modal-prop">
          <div class="modal-prop-label">Density</div>
          <div class="modal-prop-value">${densityStr}</div>
        </div>
        <div class="modal-prop">
          <div class="modal-prop-label">Discovered</div>
          <div class="modal-prop-value">${discoveredStr}</div>
        </div>
        <div class="modal-prop">
          <div class="modal-prop-label">Melting Point</div>
          <div class="modal-prop-value">${formatTemp(el.melt)}</div>
        </div>
        <div class="modal-prop">
          <div class="modal-prop-label">Boiling Point</div>
          <div class="modal-prop-value">${formatTemp(el.boil)}</div>
        </div>
        <div class="modal-prop modal-electron-config">
          <div class="modal-prop-label">Electron Configuration</div>
          <div class="modal-prop-value">${el.electronConfig}</div>
        </div>
      </div>
    `;

    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  // ===== EVENT LISTENERS =====
  modalClose.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // ===== INIT =====
  buildLegend();
  buildGrid();
  buildTray();
  updateStats();
})();
