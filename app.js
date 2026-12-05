(function () {
  // --- Управление 3D сценой ---
  const skinLabel = document.getElementById('viewer-skin-label');
  const skinNames = {
    classic: 'ИЗДАНИЕ: КЛАССИКА 0.25',
    amber: 'ИЗДАНИЕ: КЕДРОВАЯ РЕЗЕРВ',
    obsidian: 'ИЗДАНИЕ: НОЧНОЙ ЛЮКС',
  };

  document.querySelectorAll('[data-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-skin]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const skin = btn.getAttribute('data-skin');
      if (skinLabel && skinNames[skin]) {
        skinLabel.textContent = skinNames[skin];
      }
      window.Chekushka3D?.setSkin(skin);
    });
  });

  const btnAuto = document.getElementById('btn-autorotate');
  let autoRotate = true;
  btnAuto?.addEventListener('click', () => {
    autoRotate = !autoRotate;
    window.Chekushka3D?.setAutoRotate(autoRotate);
    btnAuto.classList.toggle('active', autoRotate);
  });

  const btnCap = document.getElementById('btn-cap');
  const heroCapBtn = document.getElementById('hero-cap-btn');
  function handleCapToggle() {
    const open = window.Chekushka3D?.toggleCap();
    btnCap?.classList.toggle('active', Boolean(open));
    if (heroCapBtn) {
      heroCapBtn.textContent = open ? 'Закрутить крышку' : 'Открутить крышку';
    }
  }
  btnCap?.addEventListener('click', handleCapToggle);
  heroCapBtn?.addEventListener('click', handleCapToggle);

  const btnShake = document.getElementById('btn-shake');
  const heroShakeBtn = document.getElementById('hero-shake-btn');
  function handleShake() {
    window.Chekushka3D?.triggerShake();
    btnShake?.classList.add('active');
    setTimeout(() => btnShake?.classList.remove('active'), 1100);
  }
  btnShake?.addEventListener('click', handleShake);
  heroShakeBtn?.addEventListener('click', handleShake);

  const btnExplode = document.getElementById('btn-explode');
  btnExplode?.addEventListener('click', () => {
    const exploded = window.Chekushka3D?.toggleExplode();
    btnExplode.classList.toggle('active', Boolean(exploded));
  });

  // --- Калькулятор душевного вечера ---
  const peopleInput = document.getElementById('calc-people');
  const peopleVal = document.getElementById('calc-people-val');
  const verdictTitle = document.getElementById('calc-verdict-title');
  const verdictDesc = document.getElementById('calc-verdict-desc');
  const barDip = document.getElementById('bar-diplomacy');
  const barDipVal = document.getElementById('bar-diplomacy-val');
  const barMorn = document.getElementById('bar-morning');
  const barMornVal = document.getElementById('bar-morning-val');
  const barRisk = document.getElementById('bar-risk');
  const barRiskVal = document.getElementById('bar-risk-val');

  let currentOcc = 'friday';
  let currentSnack = 'normal';

  const occasionMeta = {
    friday: { dipBonus: 4, riskBonus: 1, note: 'идеально снять недельное напряжение без последствий для субботы.' },
    garage: { dipBonus: 8, riskBonus: -1, note: 'отличный повод обсудить карбюратор, резину и вечные ценности.' },
    philosophy: { dipBonus: 10, riskBonus: 2, note: 'ровно столько, чтобы за час переизобрести смысл жизни на кухне.' },
    fishing: { dipBonus: 6, riskBonus: 0, note: 'компактно умещается в ящик со снастями и греет душу у костра.' },
  };

  const snackMeta = {
    light: { mornBonus: -5, riskBonus: 4 },
    normal: { mornBonus: 2, riskBonus: 0 },
    feast: { mornBonus: 6, riskBonus: -2 },
  };

  function updateCalculator() {
    if (!peopleInput) return;
    const people = Number(peopleInput.value);
    const mlPerPerson = Math.round(250 / people);
    peopleVal.textContent = `${people} чел. (~${mlPerPerson} мл на чел.)`;

    const occ = occasionMeta[currentOcc] || occasionMeta.friday;
    const snk = snackMeta[currentSnack] || snackMeta.normal;

    const diplomacy = Math.min(99, Math.max(68, 88 - Math.abs(people - 2) * 4 + occ.dipBonus));
    const morning = Math.min(100, Math.max(82, 92 + people * 2 + snk.mornBonus));
    const risk = Math.min(18, Math.max(1, 6 - people + occ.riskBonus + snk.riskBonus));

    if (people === 1) {
      verdictTitle.textContent = 'Режим «Тихий философ»';
      verdictDesc.textContent = `250 мл в одного — ${occ.note} Главное не забыть хорошую закуску и вовремя поставить сериал.`;
    } else if (people === 2) {
      verdictTitle.textContent = 'Золотой дуэт 0.25';
      verdictDesc.textContent = `По 125 мл на брата — ${occ.note} Никто не уходит в отрыв, зато разговор получается на все 100%.`;
    } else if (people <= 4) {
      verdictTitle.textContent = 'Символический аперитив';
      verdictDesc.textContent = `По ${mlPerPerson} мл каждому — чисто «за встречу» и блеск в глазах. Утро завтра будет идеально бодрым.`;
    } else {
      verdictTitle.textContent = 'Демо-версия на компанию';
      verdictDesc.textContent = `По ${mlPerPerson} мл на человека — хватит ровно на один громкий тост. Возможно, кто-то предложит сбегать за второй!`;
    }

    barDip.style.width = `${diplomacy}%`;
    barDipVal.textContent = `${diplomacy}%`;
    barMorn.style.width = `${morning}%`;
    barMornVal.textContent = `${morning}%`;
    barRisk.style.width = `${risk}%`;
    barRiskVal.textContent = `${risk}%`;
  }

  peopleInput?.addEventListener('input', updateCalculator);

  document.querySelectorAll('#calc-occasion .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#calc-occasion .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentOcc = btn.getAttribute('data-occ') || 'friday';
      updateCalculator();
    });
  });

  document.querySelectorAll('#calc-snack .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#calc-snack .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentSnack = btn.getAttribute('data-snack') || 'normal';
      updateCalculator();
    });
  });

  updateCalculator();
})();
