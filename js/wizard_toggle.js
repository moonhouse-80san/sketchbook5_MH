/* 상단 메뉴의 위저드 사용 켜기/끄기 버튼 */
jQuery(function ($) {
  $(document).on('click', '.mh_wz_toggle', function (e) {
    e.preventDefault();
    var skinUrl = $(this).attr('data-skin-url');
    var $form = $('#bd_wizard_scroll').find('form').first();

    // 꺼져 있으면 설정 폼이 로드되지 않으므로 스킨 설정 페이지에서 켠다.
    if (!$(this).hasClass('on') || !$form.length) {
      location.href = skinUrl;
      return;
    }
    if (!confirm('위저드 사용을 끄시겠습니까?')) return;

    var data = $form.serializeArray();
    var found = false;
    $.each(data, function (i, item) {
      if (item.name === 'wizard') {
        item.value = 'N';
        found = true;
      }
    });
    if (!found) data.push({ name: 'wizard', value: 'N' });

    $.post(request_uri, data).always(function () {
      location.reload();
    });
  });
});
