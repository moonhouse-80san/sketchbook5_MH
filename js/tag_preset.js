/* 글쓰기 태그 입력칸 클릭 시 등록된 태그 목록 열기 (skin.xml: tag_preset) */
(function ($) {
  $(function () {
    var $input = $('#tags');
    if (!$input.length) return;
    if (window.tagPresetList) return; // 태그 프리셋 애드온이 있으면 애드온이 게시판 태그까지 함께 처리

    var presets = [];
    $.each(String($input.attr('data-presets') || '').split(/[,\n\r]+/), function (i, v) {
      v = $.trim(v);
      if (v && $.inArray(v, presets) < 0) presets.push(v);
    });
    if (!presets.length) return;

    var $box = $('<div class="tag_preset_box" style="display:none"></div>');
    var $list = $('<div class="tag_preset_list"></div>').appendTo($box);
    var $close = $('<button type="button" class="tag_preset_close">닫기</button>').appendTo($box);

    function getTags() {
      var tags = [];
      $.each($input.val().split(','), function (i, v) {
        v = $.trim(v);
        if (v) tags.push(v);
      });
      return tags;
    }

    function refresh() {
      var cur = getTags();
      $list.children().each(function () {
        $(this).toggleClass('on', $.inArray($(this).attr('data-tag'), cur) > -1);
      });
    }

    $.each(presets, function (i, tag) {
      $('<button type="button" class="tag_preset_item"></button>').attr('data-tag', tag).text(tag).appendTo($list);
    });

    $input.closest('.itx_wrp').append($box);

    $box.on('mousedown', function (e) {
      e.preventDefault();
    });

    $list.on('click', '.tag_preset_item', function () {
      var tag = $(this).attr('data-tag');
      var cur = getTags();
      var idx = $.inArray(tag, cur);
      if (idx > -1) cur.splice(idx, 1);
      else cur.push(tag);
      $input.val(cur.join(', ')).trigger('change');
      refresh();
    });

    $close.on('click', function () {
      $box.hide();
    });

    $input.on('focus click', function () {
      refresh();
      $box.show();
    }).on('input keyup', refresh);

    $(document).on('mousedown touchstart', function (e) {
      if (!$(e.target).closest($input.closest('.itx_wrp')).length) $box.hide();
    });
  });
})(jQuery);
