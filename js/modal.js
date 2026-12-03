/* =========================================
   가운데 팝업 (모달)
   사용법:
   <article class="card card--clickable" data-modal-open="my-modal">...</article>

   <dialog class="modal" id="my-modal">
     <div class="modal-header">
       <h2>제목</h2>
       <button type="button" class="modal-close" data-modal-close>✕</button>
     </div>
     <div class="modal-body">...</div>
   </dialog>

   - data-modal-open 이 붙은 요소를 클릭(또는 Enter·Space)하면 팝업이 열립니다.
   - ✕ 버튼, 팝업 바깥 어두운 부분 클릭, Esc 키로 닫힙니다.
   ========================================= */

(function () {
  function openModal(id) {
    const dialog = document.getElementById(id);
    if (!dialog || typeof dialog.showModal !== "function") return;
    dialog.showModal();
  }

  // 여는 요소: 클릭 + 키보드
  document.querySelectorAll("[data-modal-open]").forEach(function (opener) {
    if (!opener.matches("button, a")) {
      opener.setAttribute("role", "button");
      opener.tabIndex = 0;
    }
    opener.setAttribute("aria-haspopup", "dialog");

    opener.addEventListener("click", function () {
      openModal(opener.dataset.modalOpen);
    });

    opener.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(opener.dataset.modalOpen);
      }
    });
  });

  // 닫기: ✕ 버튼, 바깥 클릭 (Esc 는 브라우저가 처리)
  document.querySelectorAll("dialog.modal").forEach(function (dialog) {
    dialog.querySelectorAll("[data-modal-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        dialog.close();
      });
    });

    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  });
})();
