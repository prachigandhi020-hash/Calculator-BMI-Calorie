/* ═══════════════════════════════════════════════════════════════
   Everyday Calculators — Premium Animations & 3D Background
   GSAP entrance animations, ScrollTrigger, Three.js hero,
   micro-interactions, copy buttons, result animations
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  /* ─── Three.js Lightweight Hero Background ────────────────── */
  function initHeroBackground() {
    if (prefersReducedMotion || typeof THREE === 'undefined') return;

    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 30;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true });
    } catch (e) {
      canvas.style.display = 'none';
      return;
    }
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1 : 1.5));
    renderer.setClearColor(0x000000, 0);

    // Floating geometric objects
    const objects = [];
    const geometries = [
      new THREE.IcosahedronGeometry(1.2, 0),
      new THREE.OctahedronGeometry(1, 0),
      new THREE.TetrahedronGeometry(1, 0),
      new THREE.TorusGeometry(0.8, 0.3, 8, 16),
      new THREE.DodecahedronGeometry(0.9, 0),
      new THREE.SphereGeometry(0.7, 12, 12)
    ];

    const objectCount = isMobile ? 8 : 14;

    for (let i = 0; i < objectCount; i++) {
      const geometry = geometries[i % geometries.length];
      const material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color().setHSL(0.6 + Math.random() * 0.2, 0.6, 0.3 + Math.random() * 0.2),
        transparent: true,
        opacity: 0.2 + Math.random() * 0.15,
        roughness: 0.4,
        metalness: 0.6,
        wireframe: Math.random() > 0.5
      });

      const mesh = new THREE.Mesh(geometry, material);
      const spread = isMobile ? 18 : 28;
      mesh.position.set(
        (Math.random() - 0.5) * spread,
        (Math.random() - 0.5) * spread * 0.6,
        (Math.random() - 0.5) * 15 - 5
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      const s = 0.5 + Math.random() * 1.5;
      mesh.scale.setScalar(s);

      mesh.userData = {
        rotSpeed: { x: (Math.random() - 0.5) * 0.008, y: (Math.random() - 0.5) * 0.008 },
        floatSpeed: 0.3 + Math.random() * 0.5,
        floatAmplitude: 0.3 + Math.random() * 0.6,
        baseY: mesh.position.y
      };

      scene.add(mesh);
      objects.push(mesh);
    }

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x1a1a3e, 0.5);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x6366f1, 1.5, 50);
    pointLight1.position.set(10, 10, 10);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x7c3aed, 1, 50);
    pointLight2.position.set(-10, -5, 5);
    scene.add(pointLight2);

    const pointLight3 = new THREE.PointLight(0x22d3ee, 0.8, 40);
    pointLight3.position.set(0, 8, -5);
    scene.add(pointLight3);

    // Mouse tracking
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let mouseActive = false;

    document.addEventListener('mousemove', (e) => {
      mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      mouseActive = true;
    }, { passive: true });

    // Resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      }, 200);
    }, { passive: true });

    // Animation loop
    let animationId;
    const clock = new THREE.Clock();

    function animate() {
      animationId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smooth mouse interpolation
      if (mouseActive) {
        mouse.x += (mouse.targetX - mouse.x) * 0.03;
        mouse.y += (mouse.targetY - mouse.y) * 0.03;
      }

      objects.forEach((obj) => {
        const d = obj.userData;
        obj.rotation.x += d.rotSpeed.x;
        obj.rotation.y += d.rotSpeed.y;
        obj.position.y = d.baseY + Math.sin(elapsed * d.floatSpeed) * d.floatAmplitude;

        if (mouseActive) {
          obj.position.x += mouse.x * 0.02;
          obj.position.y += -mouse.y * 0.015;
        }
      });

      // Gentle camera sway
      camera.position.x = mouse.x * 1.5;
      camera.position.y = -mouse.y * 1;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    }

    animate();

    // Scroll-based opacity
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.to(canvas, {
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: {
          trigger: document.body,
          start: 'top top',
          end: '600px top',
          scrub: true
        }
      });
    }

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
      cancelAnimationFrame(animationId);
      renderer.dispose();
      objects.forEach(obj => {
        obj.geometry.dispose();
        obj.material.dispose();
      });
    });
  }

  /* ─── GSAP Animations ─────────────────────────────────────── */
  function initAnimations() {
    if (typeof gsap === 'undefined') {
      // Fallback: make everything visible
      document.querySelectorAll('.page-header, .page-subtitle, .tabs, .calculator').forEach(el => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    // Use gsap.context for proper cleanup
    const ctx = gsap.context(() => {

      // Skip animations for reduced motion
      if (prefersReducedMotion) {
        gsap.set(['.page-header', '.page-subtitle', '.tabs', '.calculator'], { opacity: 1, y: 0 });
        return;
      }

      /* ── Entrance Timeline ──────────────────────────── */
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      // Header entrance
      tl.to('.page-header', {
        opacity: 1,
        duration: 0.8
      })
      .from('.brand-icon', {
        scale: 0,
        rotation: -180,
        duration: 0.6,
        ease: 'back.out(1.7)'
      }, '-=0.5')
      .from('h1', {
        y: 20,
        opacity: 0,
        duration: 0.6
      }, '-=0.3');

      // Subtitle
      if (document.querySelector('.page-subtitle')) {
        tl.to('.page-subtitle', {
          opacity: 1,
          y: 0,
          duration: 0.5
        }, '-=0.2');
      }

      // Tabs with stagger
      tl.to('.tabs', {
        opacity: 1,
        duration: 0.5
      }, '-=0.2')
      .from('.tab', {
        y: 15,
        opacity: 0,
        duration: 0.4,
        stagger: 0.1,
        ease: 'power2.out'
      }, '-=0.3');

      // Active calculator panel
      tl.to('.calculator:not([hidden])', {
        opacity: 1,
        y: 0,
        duration: 0.6,
        ease: 'power2.out'
      }, '-=0.15')
      .from('.calculator:not([hidden]) .section-heading', {
        y: 15,
        opacity: 0,
        duration: 0.4
      }, '-=0.3')
      .from('.calculator:not([hidden]) .field', {
        y: 15,
        opacity: 0,
        duration: 0.3,
        stagger: 0.06,
        ease: 'power2.out'
      }, '-=0.2')
      .from('.calculator:not([hidden]) .actions', {
        y: 10,
        opacity: 0,
        duration: 0.3
      }, '-=0.1')
      .from('.calculator:not([hidden]) .result-item', {
        y: 10,
        opacity: 0,
        duration: 0.3,
        stagger: 0.05
      }, '-=0.1');

      /* ── Scroll-triggered Section Animations ────────── */
      if (typeof ScrollTrigger !== 'undefined') {
        document.querySelectorAll('.reference-section').forEach((section) => {
          gsap.from(section, {
            y: 30,
            opacity: 0,
            duration: 0.7,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 85%',
              once: true
            }
          });

          // Stagger FAQ items
          const details = section.querySelectorAll('details');
          if (details.length) {
            gsap.from(details, {
              y: 15,
              opacity: 0,
              duration: 0.4,
              stagger: 0.08,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: section,
                start: 'top 75%',
                once: true
              }
            });
          }

          // Table animation
          const table = section.querySelector('table');
          if (table) {
            gsap.from(table, {
              y: 20,
              opacity: 0,
              duration: 0.5,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: table,
                start: 'top 85%',
                once: true
              }
            });
          }
        });

        // Footer
        gsap.from('.page-footer', {
          y: 20,
          opacity: 0,
          duration: 0.5,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.page-footer',
            start: 'top 90%',
            once: true
          }
        });
      }

    }); // end gsap.context

    return ctx;
  }

  /* ─── Tab Switch Animations ──────────────────────────────── */
  function initTabAnimations() {
    const tabs = document.querySelectorAll('[role="tab"]');

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const panelId = tab.getAttribute('aria-controls');
        const panel = document.getElementById(panelId);
        if (!panel || typeof gsap === 'undefined' || prefersReducedMotion) return;

        // Animate panel entrance
        gsap.fromTo(panel, {
          opacity: 0,
          y: 20
        }, {
          opacity: 1,
          y: 0,
          duration: 0.45,
          ease: 'power2.out'
        });

        // Stagger internal elements
        const fields = panel.querySelectorAll('.field');
        if (fields.length) {
          gsap.fromTo(fields, {
            y: 10,
            opacity: 0
          }, {
            y: 0,
            opacity: 1,
            duration: 0.3,
            stagger: 0.04,
            ease: 'power2.out',
            delay: 0.15
          });
        }

        const results = panel.querySelectorAll('.result-item');
        if (results.length) {
          gsap.fromTo(results, {
            y: 8,
            opacity: 0
          }, {
            y: 0,
            opacity: 1,
            duration: 0.25,
            stagger: 0.03,
            delay: 0.25
          });
        }
      });
    });
  }

  /* ─── Calculator Card Mouse Tracking ─────────────────────── */
  function initCardInteractions() {
    const calculators = document.querySelectorAll('.calculator');

    calculators.forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', x + '%');
        card.style.setProperty('--my', y + '%');
      });
    });
  }

  /* ─── Button Press Feedback ──────────────────────────────── */
  function initButtonFeedback() {
    document.querySelectorAll('.primary-button').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof gsap === 'undefined' || prefersReducedMotion) return;
        gsap.fromTo(btn, {
          scale: 0.96
        }, {
          scale: 1,
          duration: 0.3,
          ease: 'elastic.out(1, 0.5)'
        });
      });
    });
  }

  /* ─── Animated Number Transitions ────────────────────────── */
  function initResultAnimations() {
    // Observe result changes
    const resultElements = document.querySelectorAll('[data-result]');

    resultElements.forEach((el) => {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === 'childList' || mutation.type === 'characterData') {
            const newText = el.textContent;
            if (newText && newText !== '--' && typeof gsap !== 'undefined' && !prefersReducedMotion) {
              gsap.fromTo(el, {
                scale: 0.9,
                opacity: 0.3
              }, {
                scale: 1,
                opacity: 1,
                duration: 0.35,
                ease: 'back.out(1.5)'
              });
            }
          }
        }
      });

      observer.observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  /* ─── Copy Result Buttons ────────────────────────────────── */
  function initCopyButtons() {
    const resultItems = document.querySelectorAll('.result-item');

    resultItems.forEach((item) => {
      const strong = item.querySelector('strong[data-result]');
      if (!strong) return;

      const btn = document.createElement('button');
      btn.className = 'copy-btn';
      btn.type = 'button';
      btn.innerHTML = '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy';
      btn.setAttribute('aria-label', 'Copy result');
      btn.title = 'Copy to clipboard';

      btn.addEventListener('click', async () => {
        const text = strong.textContent;
        if (!text || text === '--') return;

        try {
          await navigator.clipboard.writeText(text);
          btn.innerHTML = '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg> Copied!';
          btn.classList.add('copied');

          setTimeout(() => {
            btn.innerHTML = '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy';
            btn.classList.remove('copied');
          }, 2000);
        } catch (err) {
          // Clipboard API not available
        }
      });

      item.appendChild(btn);
    });
  }

  /* ─── Tab Icons ──────────────────────────────────────────── */
  function addTabIcons() {
    const iconMap = {
      'tab-interest': '💰',
      'tab-bmi': '⚖️',
      'tab-calories': '🔥'
    };

    Object.entries(iconMap).forEach(([id, icon]) => {
      const tab = document.getElementById(id);
      if (tab) {
        const iconSpan = document.createElement('span');
        iconSpan.className = 'tab-icon';
        iconSpan.textContent = icon;
        iconSpan.setAttribute('aria-hidden', 'true');
        tab.prepend(iconSpan);
      }
    });
  }

  /* ─── Subtitle ───────────────────────────────────────────── */
  function addSubtitle() {
    const header = document.querySelector('.page-header');
    if (!header) return;

    const existing = document.querySelector('.page-subtitle');
    if (existing) return;

    const subtitle = document.createElement('p');
    subtitle.className = 'page-subtitle';
    subtitle.textContent = 'Fast, beautiful calculators for interest, BMI, and daily calories — all in one place.';
    header.insertAdjacentElement('afterend', subtitle);
  }

  /* ─── Smooth Scroll for Anchor Links ─────────────────────── */
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const target = document.querySelector(link.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ─── Initialize Everything ──────────────────────────────── */
  function init() {
    addSubtitle();
    addTabIcons();
    initCopyButtons();
    initCardInteractions();
    initButtonFeedback();
    initResultAnimations();
    initSmoothScroll();

    // Wait for GSAP and Three.js to load
    requestAnimationFrame(() => {
      initAnimations();
      initTabAnimations();
      // Delay 3D slightly to prioritize above-the-fold content
      setTimeout(() => initHeroBackground(), 300);
    });
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
