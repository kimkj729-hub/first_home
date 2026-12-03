/* =========================================
   탭 전환
   사용법:
   <nav class="tabs" data-tabs>
     <button class="tab" data-tab-target="panel-a">A</button>
     <button class="tab" data-tab-target="panel-b">B</button>
   </nav>
   <section class="tab-panel" id="panel-a">...</section>
   <section class="tab-panel" id="panel-b" hidden>...</section>

   - 주소 끝에 #panel-b 가 있으면 그 탭이 열립니다.
   - 메뉴의 <a href="이페이지.html#panel-b"> 링크를 눌러도 전환되고,
     지금 열린 탭과 연결된 링크에는 .is-current 가 붙습니다.
   ========================================= */

(function () {
  const tabLists = document.querySelectorAll("[data-tabs]");

  function activate(tabList, targetId, updateHash) {
    const tabs = tabList.querySelectorAll("[data-tab-target]");

    tabs.forEach(function (tab) {
      const panel = document.getElementById(tab.dataset.tabTarget);
      const isActive = tab.dataset.tabTarget === targetId;

      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
      tab.tabIndex = isActive ? 0 : -1;
      if (panel) panel.hidden = !isActive;
    });

    if (updateHash) {
      try {
        history.replaceState(null, "", "#" + targetId);
      } catch (e) {
        // 주소를 바꿀 수 없는 환경이면 탭 전환만 합니다
      }
    }

    syncLinks(targetId);
  }

  // 이 페이지의 탭을 가리키는 링크인지 확인하고, 그 탭 아이디를 돌려줍니다
  function tabIdOfLink(link) {
    if (!link.hash || link.pathname !== location.pathname) return null;
    const id = decodeURIComponent(link.hash.slice(1));
    return document.querySelector('[data-tab-target="' + id + '"]') ? id : null;
  }

  // 메뉴(헤더 내비게이션 등)의 링크 중 지금 탭과 연결된 것에 표시
  function syncLinks(activeId) {
    document.querySelectorAll("a[href*='#']").forEach(function (link) {
      const id = tabIdOfLink(link);
      if (!id) return;
      const isCurrent = id === activeId;
      link.classList.toggle("is-current", isCurrent);
      if (isCurrent) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  // 메뉴 링크를 누르면 페이지를 다시 읽지 않고 바로 탭 전환
  document.addEventListener("click", function (e) {
    const link = e.target.closest("a");
    if (!link) return;
    const id = tabIdOfLink(link);
    if (!id) return;

    e.preventDefault();
    tabLists.forEach(function (tabList) {
      if (tabList.querySelector('[data-tab-target="' + id + '"]')) {
        activate(tabList, id, true);
        tabList.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // 주소의 #아이디 에 맞는 탭 열기
  function activateFromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return false;

    let found = false;
    tabLists.forEach(function (tabList) {
      if (tabList.querySelector('[data-tab-target="' + id + '"]')) {
        activate(tabList, id, false);
        tabList.scrollIntoView({ behavior: "smooth", block: "start" });
        found = true;
      }
    });
    return found;
  }

  tabLists.forEach(function (tabList) {
    const tabs = Array.from(tabList.querySelectorAll("[data-tab-target]"));

    tabList.setAttribute("role", "tablist");
    tabs.forEach(function (tab) {
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", tab.dataset.tabTarget);
      const panel = document.getElementById(tab.dataset.tabTarget);
      if (panel) panel.setAttribute("role", "tabpanel");

      // 클릭으로 전환
      tab.addEventListener("click", function () {
        activate(tabList, tab.dataset.tabTarget, true);
      });

      // 키보드 ← → 로 전환
      tab.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const step = e.key === "ArrowRight" ? 1 : -1;
        const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
        activate(tabList, next.dataset.tabTarget, true);
        next.focus();
      });
    });

    // 처음 열 때: 첫 번째 탭
    activate(tabList, tabs[0].dataset.tabTarget, false);
  });

  activateFromHash();
  window.addEventListener("hashchange", activateFromHash);
})();
