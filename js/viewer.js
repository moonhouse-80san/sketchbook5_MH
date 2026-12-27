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
	var v = jQuery('#viewer_lst');
	if(!v.length) return;
	v.find('#viewer_lst_tg').click(function(){
		if(v.hasClass('open')){
			v.animate({left:-455},{duration:750,specialEasing:{left:'easeInOutBack'},complete:function(){
				jQuery(this).removeClass('open');
			},step:null,queue:false});
			jQuery.removeCookie('viewer_lst_cookie');
		} else {
			v.animate({left:-100},{duration:500,specialEasing:{left:'easeOutBack'}}).addClass('open');
			jQuery.cookie('viewer_lst_cookie','open');
		};
	});
	v.find('#viewer_lst_scroll').height(v.height()-132).imagesLoaded(function(){
		v.find('#viewer_lst_scroll').mCustomScrollbar({
			mouseWheelPixels:240,
			scrollButtons:{
				enable:true
			}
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
	var $body = $('body');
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
		spread = Math.max(0, Math.min(spread, Math.ceil(total / perView) - 1));
		$article.css('transform', 'translateX(' + (-spread * step) + 'px)');

		var left = spread * perView + 1;
		$stage.find('.vbook-page-num.left').text(left);
		$stage.find('.vbook-page-num.right').text((perView === 2 && left < total) ? left + 1 : '');
		$stage.find('.vbook-indicator').text((spread + 1) + ' / ' + Math.ceil(total / perView));
		$stage.find('.vbook-btn.prev, .vbook-zone.prev').prop('disabled', spread <= 0);
		$stage.find('.vbook-btn.next, .vbook-zone.next').prop('disabled', spread >= Math.ceil(total / perView) - 1);
	}

	function layout(){
		if(!$stage) return;
		var ratio = spread * perView / total;

		perView = window.innerWidth <= 768 ? 1 : 2;
		$stage.toggleClass('is-single', perView === 1);
		$win.scrollLeft(0).scrollTop(0);

		var w = $win.width(), h = $win.height();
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
		var next = spread + delta;
		if(next < 0 || next >= Math.ceil(total / perView)) return;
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

		$stage = $(
			'<div class="vbook-stage">' +
				'<div class="vbook-title"></div>' +
				'<div class="vbook-spread">' +
					'<div class="vbook-window"></div>' +
					'<span class="vbook-page-num left"></span><span class="vbook-page-num right"></span>' +
					'<div class="vbook-zone prev" title="이전 쪽"></div>' +
					'<div class="vbook-zone next" title="다음 쪽"></div>' +
				'</div>' +
				'<div class="vbook-bar"><span class="vbook-indicator"></span></div>' +
				'<button type="button" class="vbook-btn prev" title="이전 쪽" aria-label="이전 쪽">‹</button>' +
				'<button type="button" class="vbook-btn next" title="다음 쪽" aria-label="다음 쪽">›</button>' +
			'</div>'
		);
		$spread = $stage.find('.vbook-spread');
		$win = $stage.find('.vbook-window');
		$stage.find('.vbook-title').text($.trim(root.find('.rd_hd h1').first().text()) || document.title);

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

	var saved = 'scroll';
	try { saved = localStorage.getItem(KEY) || 'scroll'; } catch(e) {}
	setMode(saved === 'book' ? 'book' : 'scroll');
}

jQuery(function($){
	viewerPrevNext();
	viewerList();
	viewerBookMode();
});

jQuery(window).resize(function(){
	var v = jQuery('#viewer_lst');
	if(v.length && v.find('#viewer_lst_scroll').length){
		jQuery('#viewer_lst_scroll').height(jQuery('#viewer_lst').height()-132);
		try { jQuery('#viewer_lst_scroll').mCustomScrollbar('update'); } catch(e) {}
	}
});
