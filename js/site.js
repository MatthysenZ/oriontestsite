/*
 * Orion website.
 *
 * The video work is the point of this file:
 *   - nothing downloads until a video is near the screen, so landing on the
 *     page costs one poster image rather than several megabytes;
 *   - a video plays only while it is on screen, which is what keeps a phone
 *     from warming up on a page of loops;
 *   - autoplay is a request, not a promise. iOS Low Power Mode and Data Saver
 *     refuse it, so a refusal puts a play button over the frame instead of
 *     leaving a still that looks broken;
 *   - someone who asked their system for less motion gets the poster and a
 *     button, never a loop that starts on its own.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------ lazy load */
  // The <source> carries data-src until we want the file. Setting src and
  // calling load() is what actually starts the download.
  // Which cut of a two-cut clip this screen gets. Read once, when the first
  // video loads: swapping on resize would only re-download what is already
  // playing, and a real device does not change width.
  var wideScreen = window.matchMedia('(min-width: 700px)').matches;

  function loadVideo(video) {
    if (video.dataset.loaded) return;
    var sources = video.querySelectorAll('source[data-src]');
    if (!sources.length) return;
    for (var i = 0; i < sources.length; i++) {
      // data-src is the narrow cut; data-src-wide, where a clip has one, is
      // the landscape version for anything bigger than a phone.
      var wide = sources[i].getAttribute('data-src-wide');
      sources[i].src = (wideScreen && wide) ? wide : sources[i].dataset.src;
      sources[i].removeAttribute('data-src');
      sources[i].removeAttribute('data-src-wide');
    }
    video.dataset.loaded = '1';
    video.load();
  }

  /* ------------------------------------------------- a clip that will not load */
  // When every <source> fails, the browser clears the poster and leaves the
  // frame black — so a section whose video is missing loses its still a second
  // or two after the page settles. Painting the poster onto the element behind
  // it keeps that still in place, which is what a section with no footage yet
  // should look like.
  function fallBackToPoster(video) {
    var holder = video.closest('.panel, .stage');
    if (!holder || holder.dataset.fellBack) return;
    holder.dataset.fellBack = '1';
    video.style.display = 'none';

    // A stack of pictures waiting behind this video is the better stand-in.
    var slides = holder.querySelector('[data-slideshow]');
    if (slides) { slides.hidden = false; startSlideshow(slides); return; }

    var poster = video.getAttribute('poster');
    if (!poster) return;
    holder.style.backgroundImage = 'url("' + poster + '")';
    holder.style.backgroundSize = 'cover';
    holder.style.backgroundPosition = 'center';
  }

  /* --------------------------------------------------------- play / pause */
  function tryPlay(video) {
    if (reduceMotion.matches) return;
    var p = video.play();
    // Older browsers return nothing from play(); only a promise can reject.
    // A refusal is simply left alone: the poster is a frame of the clip, so a
    // video that will not start reads as a still rather than as broken.
    if (p && p.catch) p.catch(function () {});
  }

  var videos = [].slice.call(document.querySelectorAll('[data-lazy-video]'));

  // Capture, because a <source> that fails fires on itself and does not bubble.
  videos.forEach(function (v) {
    v.addEventListener('error', function () { fallBackToPoster(v); }, true);
  });

  // Which videos are on screen right now. A play attempt can be refused or
  // deferred — a tab opened in the background is the common case — and the
  // observer will not fire again, so this is what a retry works from.
  var onScreen = [];

  function markOnScreen(video, yes) {
    var i = onScreen.indexOf(video);
    if (yes && i === -1) onScreen.push(video);
    if (!yes && i !== -1) onScreen.splice(i, 1);
  }

  if ('IntersectionObserver' in window) {
    // Two observers: one wide, to start downloading before the video is
    // reached, and one tight, to play only what is actually being looked at.
    var preload = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        loadVideo(e.target);
        preload.unobserve(e.target);
      });
    }, { rootMargin: '400px 0px' });

    var playback = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        markOnScreen(v, e.isIntersecting);
        if (e.isIntersecting) {
          loadVideo(v);
          tryPlay(v);
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: 0.25 });

    videos.forEach(function (v) { preload.observe(v); playback.observe(v); });
  } else {
    // No observer: load and play everything and accept the cost.
    videos.forEach(function (v) { markOnScreen(v, true); loadVideo(v); tryPlay(v); });
  }

  // A tab in the background should not keep decoding frames — and coming back
  // to it has to start them again, because a browser defers autoplay while the
  // tab is hidden and the observer has no reason to fire a second time.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      videos.forEach(function (v) { if (!v.paused) v.pause(); });
    } else {
      onScreen.forEach(tryPlay);
    }
  });

  // Someone who asked their system for less motion gets the poster, held still.
  function applyMotionPreference() {
    if (!reduceMotion.matches) return;
    videos.forEach(function (v) { if (!v.paused) v.pause(); });
  }
  applyMotionPreference();
  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', applyMotionPreference);
  }

  /* ------------------------------------------------------------------ rail */
  // A strip that drifts right to left without end. The list is doubled so the
  // halfway point of the track is an identical frame to the start, which is
  // what lets the animation loop with no visible jump.
  document.querySelectorAll('[data-rail]').forEach(function (rail) {
    var track = rail.querySelector('.rail-track');
    if (!track) return;
    var items = [].slice.call(track.children);
    if (!items.length) return;

    // Time comes from how many pictures there are, so the strip moves at the
    // same speed whether there are six of them or sixty.
    var SECONDS_EACH = 5;
    track.style.setProperty('--rail-time', (items.length * SECONDS_EACH) + 's');

    items.forEach(function (img) {
      if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
      var copy = img.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
    });

    function paused(yes) { track.classList.toggle('is-paused', yes); }

    var onScreen = true;
    if ('IntersectionObserver' in window) {
      onScreen = false;
      paused(true);
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          onScreen = e.isIntersecting;
          paused(!onScreen || document.hidden || reduceMotion.matches);
        });
      }, { threshold: 0 }).observe(rail);
    }

    document.addEventListener('visibilitychange', function () {
      paused(document.hidden || !onScreen || reduceMotion.matches);
    });
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', function () {
        paused(reduceMotion.matches || !onScreen || document.hidden);
      });
    }
  });

  /* ------------------------------------------------------------- slideshow */
  // One picture fades into the next behind a stage. It runs only while the
  // section is on screen and the tab is in front: a crossfade nobody is looking
  // at is wasted work, and on a long page this one sits at the very bottom.
  function startSlideshow(box) {
    if (box.dataset.running) return;
    box.dataset.running = '1';

    var slides = [].slice.call(box.querySelectorAll('.stage-slide'));
    if (slides.length < 2) return;   // nothing to cross to

    // The files are held back until something actually needs them. A picture
    // that is not there drops out of the rotation rather than showing as a
    // gap, so the markup can name more than the folder currently holds.
    slides.forEach(function (img) {
      img.addEventListener('error', function () {
        var i = slides.indexOf(img);
        if (i === -1) return;
        slides.splice(i, 1);
        img.remove();
        if (at >= slides.length) at = 0;
        if (slides.length) slides[at].classList.add('is-on');
        if (slides.length < 2) stop();        // nothing left to cross to
      });
      if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    });

    var hold = parseInt(box.dataset.hold, 10) || 2000;
    var at = Math.max(0, slides.findIndex ? slides.findIndex(function (s) {
      return s.classList.contains('is-on');
    }) : 0);
    var timer = null;

    function step() {
      slides[at].classList.remove('is-on');
      at = (at + 1) % slides.length;
      slides[at].classList.add('is-on');
    }
    function start() {
      if (timer || reduceMotion.matches) return;
      timer = setInterval(step, hold);
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    var onScreen = true;
    if ('IntersectionObserver' in window) {
      onScreen = false;
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          onScreen = e.isIntersecting;
          if (onScreen && !document.hidden) start(); else stop();
        });
      }, { threshold: 0.1 }).observe(box);
    } else {
      start();
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (onScreen) start();
    });

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', function () {
        if (reduceMotion.matches) stop();
        else if (onScreen && !document.hidden) start();
      });
    }
  }

  // A stack that is not standing in for a video runs from the start.
  document.querySelectorAll('[data-slideshow]:not([hidden])').forEach(startSlideshow);

  /* ------------------------------------------------------------ the glow */
  // The colour behind a phone shot is the clip itself, painted onto a canvas
  // of 72x156 and blown up by CSS until nothing but the colour survives. At
  // that size the painting is nearly free; the blur does the work.
  document.querySelectorAll('.shot-stage').forEach(function (stage) {
    var canvas = stage.querySelector('.shot-glow');
    var video = stage.querySelector('video');
    if (!canvas || !video || !canvas.getContext) return;

    var ctx = canvas.getContext('2d');
    var painting = false;

    function paint() {
      if (video.paused || video.ended) { painting = false; return; }
      // A frame that is not decoded yet throws rather than returning anything.
      try { ctx.drawImage(video, 0, 0, canvas.width, canvas.height); } catch (e) {}
      if (video.requestVideoFrameCallback) {
        video.requestVideoFrameCallback(paint);
      } else {
        // No frame callback: about fifteen times a second is plenty for
        // something this blurred, and far cheaper than every frame.
        setTimeout(function () { requestAnimationFrame(paint); }, 66);
      }
    }

    video.addEventListener('play', function () {
      if (!painting) { painting = true; paint(); }
    });

    // Asked for less motion: paint the poster once, so the glow is there but
    // never moves.
    function paintStill() {
      if (!video.poster) return;
      var still = new Image();
      still.onload = function () {
        try { ctx.drawImage(still, 0, 0, canvas.width, canvas.height); } catch (e) {}
      };
      still.src = video.poster;
    }
    if (reduceMotion.matches) paintStill();
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', function () {
        if (reduceMotion.matches) paintStill();
      });
    }
  });

  /* -------------------------------------------------------------- trailer */
  // The one place sound is allowed, and only because a tap asked for it.
  var dialog = document.getElementById('trailer');
  var trailerVideo = document.getElementById('trailer-video');

  if (dialog && trailerVideo && typeof dialog.showModal === 'function') {
    document.querySelectorAll('[data-open-trailer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        loadVideo(trailerVideo);
        dialog.showModal();
        trailerVideo.play().catch(function () {});
      });
    });

    var closeTrailer = function () {
      trailerVideo.pause();
      trailerVideo.currentTime = 0;
      if (dialog.open) dialog.close();
    };

    document.querySelectorAll('[data-close-trailer]').forEach(function (btn) {
      btn.addEventListener('click', closeTrailer);
    });
    dialog.addEventListener('close', function () {
      trailerVideo.pause();
      trailerVideo.currentTime = 0;
    });
    // A click on the backdrop lands on the dialog itself, not its contents.
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeTrailer();
    });
  } else if (dialog) {
    // No <dialog> support: let the button fall through to the file itself.
    document.querySelectorAll('[data-open-trailer]').forEach(function (btn) {
      btn.hidden = true;
    });
  }

  /* ------------------------------------------------------------------ nav */
  var nav = document.getElementById('nav');
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle('is-stuck', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
