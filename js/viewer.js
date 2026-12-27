// Viewer Prev-Next
function viewerPrevNext(){
	jQuery('.bd_rd_prev .wrp').imagesLoaded(function(){
		var t = jQuery('.bd_rd_prev .wrp');
		t.css('margin-top',-t.height()/2+50);
	});
	jQuery('.bd_rd_next .wrp').imagesLoaded(function(){
		var t = jQuery('.bd_rd_next .wrp');
		t.css('margin-top',-t.height()/2+50);
	});
};

// Viewer List
function viewerList(){
	var $ = jQuery;
	var v = $('#viewer_lst');
	if(!v.length) return;

	function isMobileLst(){
		return window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
	}

	function openLst(){
		v.addClass('open');
		if(isMobileLst()){
			// left 를 0으로 강제 — 인라인 left:-100px / board.css left 로 좌측 잘림 방지
			v.stop(true).css({left:0, right:0, width:'100%'}).animate({bottom:0}, {duration:320, queue:false});
		} else {
			v.stop(true).css({bottom:''}).animate({left:-100},{duration:500,specialEasing:{left:'easeOutBack'},queue:false});
		}
		$.cookie('viewer_lst_cookie','open');
		updateLstScroll();
	}

	function closeLst(){
		if(isMobileLst()){
			v.stop(true).animate({bottom:'-48%'}, {duration:280, queue:false, complete:function(){
				v.removeClass('open');
			}});
		} else {
			v.stop(true).animate({left:-455},{duration:750,specialEasing:{left:'easeInOutBack'},queue:false,complete:function(){
				v.removeClass('open');
			}});
		}
		$.removeCookie('viewer_lst_cookie');
	}

	function updateLstScroll(){
		var reserve = isMobileLst() ? 72 : 132; // 모바일: 헤더+페이지 영역 축소
		var h = Math.max(80, v.height() - reserve);
		v.find('#viewer_lst_scroll').height(h);
		try { v.find('#viewer_lst_scroll').mCustomScrollbar('update'); } catch(e) {}
	}

	v.find('#viewer_lst_tg').off('click.vlist').on('click.vlist', function(){
		if(v.hasClass('open')) closeLst();
		else openLst();
	});

	if(isMobileLst()){
		v.css({left:0, right:0, width:'100%', overflow:'visible'});
		if(v.hasClass('open')) v.css({bottom:0});
		else v.css({bottom:'-48%'});
	}

	v.find('#viewer_lst_scroll').imagesLoaded(function(){
		updateLstScroll();
		v.find('#viewer_lst_scroll').mCustomScrollbar({
			mouseWheelPixels:240,
			scrollButtons:{ enable:true }
		});
	});
};

// Viewer Reading Mode (scroll <-> book)
// 본문을 복사하지 않고 원래 본문(article)을 다단(column)으로 흘려 쪽을 나눈다.
function viewerBookMode(){
	var $ = jQuery;
	var root = $('#viewer');
	var $article = root.find('article.urllink').first();
	if(!$article.length) return;

	var KEY = 'viewerReadMode';
	var FONT_KEY = 'viewerFontSize';
	var nextUrl = root.attr('data-next-url') || '';
	var nextTitle = root.attr('data-next-title') || '';
	var prevUrl = root.attr('data-prev-url') || '';
	var prevTitle = root.attr('data-prev-title') || '';
	var $body = $('body');
	// 기본 글자 크기: 모바일 18 / PC 17 (기존 14~15보다 큼)
	var defaultFont = (window.matchMedia && window.matchMedia('(max-width: 768px)').matches) ? 18 : 17;
	var fontSize = defaultFont;
	try {
		var savedFont = parseInt(localStorage.getItem(FONT_KEY), 10);
		if(savedFont >= 12 && savedFont <= 28) fontSize = savedFont;
	} catch(e) {}

	function applyFont(size){
		fontSize = Math.max(12, Math.min(28, size|0));
		root.css('--viewer-font-size', fontSize + 'px');
		root.find('.vbook-flow, article.urllink, .xe_content').css('font-size', fontSize + 'px');
		root.find('.vfont-size-label').text(fontSize);
		try { localStorage.setItem(FONT_KEY, String(fontSize)); } catch(e) {}
		if($stage) relayout();
	}

	function buildFontCtrl(){
		return $(
			'<div class="vfont-ctrl" role="group" aria-label="글자 크기">' +
				'<button type="button" class="vfont-minus" title="글자 작게" aria-label="글자 작게">A−</button>' +
				'<span class="vfont-size-label">' + fontSize + '</span>' +
				'<button type="button" class="vfont-plus" title="글자 크게" aria-label="글자 크게">A+</button>' +
			'</div>'
		);
	}

	// 스크롤 모드: 제목 우측 글자 크기
	var $scrollFont = buildFontCtrl().addClass('vfont-ctrl-scroll');
	var $titleH1 = root.find('.rd_hd h1, .rd h1.font').first();
	if($titleH1.length){
		var $wrap = $('<div class="vfont-title-row vfont-title-row-scroll"></div>');
		$titleH1.before($wrap);
		$wrap.append($titleH1).append($scrollFont);
	} else {
		$scrollFont.addClass('vfont-ctrl-fixed').appendTo(root);
	}
	root.on('click', '.vfont-minus', function(e){ e.preventDefault(); e.stopPropagation(); applyFont(fontSize - 1); });
	root.on('click', '.vfont-plus', function(e){ e.preventDefault(); e.stopPropagation(); applyFont(fontSize + 1); });
	applyFont(fontSize);
	var $stage = null, $spread, $win, $place;
	var spread = 0, total = 1, perView = 2, step = 0, busy = false, timer = null, wheelAt = 0;

	var $switch = $(
		'<div class="vbook-switch" role="group" aria-label="읽기 방식">' +
			'<button type="button" data-mode="scroll">스크롤</button>' +
			'<button type="button" data-mode="book">책 넘김</button>' +
		'</div>'
	).appendTo(root);

	function markSwitch(mode){
		$switch.find('button').each(function(){
			var on = $(this).attr('data-mode') === mode;
			$(this).toggleClass('on', on).attr('aria-pressed', on ? 'true' : 'false');
		});
	}

	function render(){
		var maxSpread = Math.max(0, Math.ceil(total / perView) - 1);
		spread = Math.max(0, Math.min(spread, maxSpread));
		$article.css('transform', 'translateX(' + (-spread * step) + 'px)');

		var left = spread * perView + 1;
		var isLast = spread >= maxSpread;
		$stage.find('.vbook-page-num.left').text(left);
		$stage.find('.vbook-page-num.right').text((perView === 2 && left < total) ? left + 1 : '');
		$stage.find('.vbook-indicator').text((spread + 1) + ' / ' + (maxSpread + 1));
		$stage.find('.vbook-btn.prev, .vbook-zone.prev').prop('disabled', spread <= 0);

		var $nextDoc = $stage.find('.vbook-next-doc');
		var $prevDoc = $stage.find('.vbook-prev-doc');
		var $docNav = $stage.find('.vbook-doc-nav');
		if(isLast && (nextUrl || prevUrl)){
			if(prevUrl){
				$prevDoc.attr('href', prevUrl)
					.text(prevTitle ? ('이전 글 · ' + prevTitle) : '이전 글로 이동')
					.show();
			} else {
				$prevDoc.hide().removeAttr('href');
			}
			if(nextUrl){
				$nextDoc.attr('href', nextUrl)
					.text(nextTitle ? ('다음 글 · ' + nextTitle) : '다음 글로 이동')
					.show();
				$stage.find('.vbook-btn.next, .vbook-zone.next').prop('disabled', false).attr('data-to-next-doc', '1');
			} else {
				$nextDoc.hide().removeAttr('href');
				$stage.find('.vbook-btn.next, .vbook-zone.next').prop('disabled', true).removeAttr('data-to-next-doc');
			}
			$docNav.show();
		} else {
			$prevDoc.hide().removeAttr('href');
			$nextDoc.hide().removeAttr('href');
			$docNav.hide();
			$stage.find('.vbook-btn.next, .vbook-zone.next').prop('disabled', isLast).removeAttr('data-to-next-doc');
		}
	}

	function layout(){
		if(!$stage) return;
		var ratio = spread * perView / total;

		perView = window.innerWidth <= 768 ? 1 : 2;
		$stage.toggleClass('is-single', perView === 1);
		$win.scrollLeft(0).scrollTop(0);

		var w = $win.width(), h = $win.height();
		// 모바일: 측정 높이가 화면보다 커져 하단이 잘리는 경우 보정
		if(window.innerWidth <= 768){
			var vv = window.visualViewport;
			var viewH = (vv && vv.height) ? vv.height : window.innerHeight;
			// 제목행 + 하단바 + 전환버튼 + 여유
			// 모바일 본문 높이 확대 (여유 여백만 제외)
			var maxSpreadH = Math.max(200, viewH - 100);
			if($spread && $spread[0]){
				var sh = $spread[0].getBoundingClientRect().height;
				if(sh > maxSpreadH) $spread[0].style.maxHeight = maxSpreadH + 'px';
			}
			h = $win.height();
			// 하단 글자 잘림 방지: 창 안쪽 여유
			if(h > maxSpreadH - 48) h = Math.max(180, maxSpreadH - 48);
		}
		var gap = perView === 1 ? 36 : 64;
		var col = Math.floor((w - gap * (perView - 1)) / perView);
		step = (col + gap) * perView;

		$spread[0].style.setProperty('--vbook-h', h + 'px');
		$article.css({
			width: (col * perView + gap * (perView - 1)) + 'px',
			height: h + 'px',
			columnWidth: col + 'px',
			columnCount: perView,
			columnGap: gap + 'px',
			columnFill: 'auto',
			transform: 'none'
		});

		// 마지막 내용이 놓인 위치로 전체 쪽수 계산
		var $end = $('<div class="vbook-end"></div>').appendTo($article);
		var endX = $end[0].getBoundingClientRect().left - $article[0].getBoundingClientRect().left;
		$end.remove();
		total = Math.max(1, Math.floor(endX / (col + gap) + 0.01) + 1, Math.ceil(($article[0].scrollWidth + gap) / (col + gap) - 0.05));

		spread = Math.floor(ratio * total / perView + 0.001);
		render();
	}

	function relayout(){
		clearTimeout(timer);
		timer = setTimeout(layout, 150);
	}

	function go(delta){
		if(!$stage || busy) return;
		var maxSpread = Math.max(0, Math.ceil(total / perView) - 1);
		var next = spread + delta;
		if(next < 0) return;
		if(next > maxSpread){
			if(delta > 0 && nextUrl) location.href = nextUrl;
			return;
		}
		busy = true;
		$win.addClass('turning');
		setTimeout(function(){
			spread = next;
			if($stage) render();
			$win.removeClass('turning');
			busy = false;
		}, 180);
	}

	function openBook(){
		if($stage) return;
		window.scrollTo(0, 0);
		$body.addClass('viewer_book');
		root.find('.vfont-title-row-scroll').hide();

		$stage = $(
			'<div class="vbook-stage">' +
				'<div class="vbook-title-row">' +
					'<div class="vbook-title"></div>' +
				'</div>' +
				'<div class="vbook-spread">' +
					'<div class="vbook-window"></div>' +
					'<span class="vbook-page-num left"></span><span class="vbook-page-num right"></span>' +
					'<div class="vbook-zone prev" title="이전 쪽"></div>' +
					'<div class="vbook-zone next" title="다음 쪽"></div>' +
				'</div>' +
				'<div class="vbook-bar"><span class="vbook-indicator"></span></div>' +
				'<div class="vbook-doc-nav" style="display:none">' +
					'<a class="vbook-prev-doc" href="#" style="display:none"></a>' +
					'<a class="vbook-next-doc" href="#" style="display:none"></a>' +
				'</div>' +
				'<button type="button" class="vbook-btn prev" title="이전 쪽" aria-label="이전 쪽">‹</button>' +
				'<button type="button" class="vbook-btn next" title="다음 쪽" aria-label="다음 쪽">›</button>' +
			'</div>'
		);
		$spread = $stage.find('.vbook-spread');
		$win = $stage.find('.vbook-window');
		$stage.find('.vbook-title').text($.trim(root.find('.rd_hd h1, .rd h1.font').first().text()) || document.title);
		$stage.find('.vbook-title-row').append(buildFontCtrl());
		applyFont(fontSize);

		$place = $('<span class="vbook-place" hidden></span>').insertBefore($article);
		$stage.appendTo($article.closest('.read_body, .rd'));
		$article.addClass('vbook-flow').appendTo($win);

		$stage.on('click', '.vbook-btn.prev, .vbook-zone.prev', function(){ go(-1); });
		$stage.on('click', '.vbook-btn.next, .vbook-zone.next', function(){ go(1); });

		$stage.on('wheel', function(e){
			e.preventDefault();
			var now = Date.now();
			if(now - wheelAt < 350) return;
			if(Math.abs(e.originalEvent.deltaY) < 20) return;
			wheelAt = now;
			go(e.originalEvent.deltaY > 0 ? 1 : -1);
		});

		var touchX = null;
		$stage.on('touchstart', function(e){
			touchX = e.originalEvent.touches[0].clientX;
		});
		$stage.on('touchend', function(e){
			if(touchX === null) return;
			var dx = e.originalEvent.changedTouches[0].clientX - touchX;
			touchX = null;
			if(Math.abs(dx) >= 40) go(dx < 0 ? 1 : -1);
		});

		$(document).on('keydown.vbook', function(e){
			var tag = (e.target && e.target.nodeName || '').toLowerCase();
			if(tag === 'input' || tag === 'textarea' || tag === 'select') return;
			if(e.keyCode === 37){ e.preventDefault(); go(-1); }
			else if(e.keyCode === 39){ e.preventDefault(); go(1); }
			else if(e.keyCode === 32){ e.preventDefault(); go(e.shiftKey ? -1 : 1); }
		});

		$(window).on('resize.vbook load.vbook', relayout);
		$article.find('img').attr('loading', 'eager').on('load.vbook', relayout);
		if(document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

		spread = 0;
		total = 1;
		layout();
	}

	function closeBook(){
		if(!$stage) return;
		clearTimeout(timer);
		root.find('.vfont-title-row-scroll').show();
		$(document).off('.vbook');
		$(window).off('.vbook');
		$article.find('img').off('.vbook');
		$article.removeClass('vbook-flow').css({width:'', height:'', columnWidth:'', columnCount:'', columnGap:'', columnFill:'', transform:''});
		$place.replaceWith($article);
		$stage.remove();
		$stage = null;
		busy = false;
		$body.removeClass('viewer_book');
		$(window).trigger('resize');
	}

	function setMode(mode){
		if(mode === 'book') openBook();
		else closeBook();
		markSwitch(mode);
	}

	$switch.on('click', 'button', function(){
		var mode = $(this).attr('data-mode');
		this.blur();
		setMode(mode);
		try { localStorage.setItem(KEY, mode); } catch(e) {}
	});

	// 인쇄할 때는 전체 본문이 나오도록 잠시 스크롤 방식으로 되돌림
	var printBook = false;
	window.addEventListener('beforeprint', function(){
		printBook = !!$stage;
		closeBook();
	});
	window.addEventListener('afterprint', function(){
		if(printBook) openBook();
	});

	// 방문자가 고른 값이 없으면 스킨 설정의 기본 읽기 방식 사용
	var saved = null;
	try { saved = localStorage.getItem(KEY); } catch(e) {}
	if(!saved) saved = root.attr('data-read_default');
	setMode(saved === 'book' ? 'book' : 'scroll');
}

jQuery(function($){
	viewerPrevNext();
	viewerList();
	viewerBookMode();
});

jQuery(window).resize(function(){
	var v = jQuery('#viewer_lst');
	if(!v.length || !v.find('#viewer_lst_scroll').length) return;
	var mobile = window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
	var reserve = mobile ? 72 : 132;
	jQuery('#viewer_lst_scroll').height(Math.max(80, v.height() - reserve));
	try { jQuery('#viewer_lst_scroll').mCustomScrollbar('update'); } catch(e) {}
	if(mobile) v.css({left:0, right:0, width:'100%'});
});
