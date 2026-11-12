/**
 * SOLA BLOOMS - INTERACTIVE LOGIC & BEHAVIORS
 * Handcrafted Sola Wood Floral Application
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbarScroll();
  initProductFiltering();
  initGalleryFiltering();
  initQuickViewModal();
  initCounters();
  initMobileNav();
  initGalleryZoom();
  initPageForms();
});

/* Form submission handling for on-page forms (Contact / Wholesale) */
function initPageForms() {
  const pageForm = document.getElementById('solaInquiryForm');
  if (!pageForm) return;

  // Check URL params in case redirected from standard non-AJAX POST
  const urlParams = new URLSearchParams(window.location.search);
  const statusParam = urlParams.get('status');
  if (statusParam === 'success') {
    showToast('Thank you! Your message has been sent successfully.', 'success');
    window.history.replaceState({}, document.title, window.location.pathname);
  } else if (statusParam === 'error') {
    showToast('Sorry, your message could not be sent. Please try again.', 'error');
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  const submitBtn = document.getElementById('inquirySubmitBtn') || pageForm.querySelector('button[type="submit"]');
  const alertBox = document.getElementById('formAlertBox');

  pageForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validate inputs
    if (!pageForm.checkValidity()) {
      pageForm.reportValidity();
      return;
    }

    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i><span>Sending Message...</span>';
    }

    if (alertBox) {
      alertBox.className = 'mb-3 d-none';
      alertBox.innerHTML = '';
    }

    try {
      const formData = new FormData(pageForm);
      formData.append('ajax', '1');

      const response = await fetch(pageForm.getAttribute('action') || 'mailvalidation.php', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json'
        },
        body: formData
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data && data.status === 'success') {
        const msg = data.message || 'Thank you! Your message has been sent successfully.';
        showToast(msg, 'success');
        if (alertBox) {
          alertBox.className = 'alert alert-success d-flex align-items-center small py-2 mb-3';
          alertBox.innerHTML = `<i class="fa-solid fa-circle-check me-2 fs-5 text-success"></i><div>${msg}</div>`;
        }
        pageForm.reset();
      } else {
        const errMsg = (data && data.message) ? data.message : 'Sorry, your message could not be sent. Please try again.';
        showToast(errMsg, 'error');
        if (alertBox) {
          alertBox.className = 'alert alert-danger d-flex align-items-center small py-2 mb-3';
          alertBox.innerHTML = `<i class="fa-solid fa-circle-exclamation me-2 fs-5 text-danger"></i><div>${errMsg}</div>`;
        }
      }
    } catch (err) {
      const errMsg = 'Sorry, your message could not be sent. Please try again.';
      showToast(errMsg, 'error');
      if (alertBox) {
        alertBox.className = 'alert alert-danger d-flex align-items-center small py-2 mb-3';
        alertBox.innerHTML = `<i class="fa-solid fa-circle-exclamation me-2 fs-5 text-danger"></i><div>${errMsg}</div>`;
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
    }
  });
}

/* 1. Navbar Scroll Effect & Active Section Highlight */
function initNavbarScroll() {
  const headerWrapper = document.querySelector('.sola-header-wrapper') || document.getElementById('siteHeader');
  const navbar = document.querySelector('.sola-navbar');
  const navLinks = document.querySelectorAll('.nav-link-custom');
  const sections = document.querySelectorAll('section[id]');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      if (headerWrapper) headerWrapper.classList.add('scrolled');
      if (navbar) navbar.classList.add('scrolled');
    } else {
      if (headerWrapper) headerWrapper.classList.remove('scrolled');
      if (navbar) navbar.classList.remove('scrolled');
    }

    // Scroll Spy only for single-page hashes if sections exist
    if (sections.length > 0) {
      let current = '';
      sections.forEach(section => {
        const sectionTop = section.offsetTop - 140;
        const sectionHeight = section.offsetHeight;
        if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
          current = section.getAttribute('id');
        }
      });

      if (current) {
        navLinks.forEach(link => {
          const href = link.getAttribute('href');
          if (href === `#${current}`) {
            link.classList.add('active');
          }
        });
      }
    }
  });
}

/* 2. Product Category Filtering */
function initProductFiltering() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const productCards = document.querySelectorAll('.product-grid-item');

  if (filterBtns.length === 0 || productCards.length === 0) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      productCards.forEach(card => {
        const category = card.getAttribute('data-category');
        if (filterValue === 'all' || category === filterValue) {
          card.style.display = 'block';
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          }, 30);
        } else {
          card.style.opacity = '0';
          card.style.transform = 'translateY(15px)';
          setTimeout(() => {
            card.style.display = 'none';
          }, 200);
        }
      });
    });
  });
}

/* 2.1 Gallery Category Filtering */
function initGalleryFiltering() {
  const galleryFilterBtns = document.querySelectorAll('.gallery-filter-btn');
  const galleryItems = document.querySelectorAll('.gallery-grid-item, .gallery-item-wrap');

  if (galleryFilterBtns.length === 0 || galleryItems.length === 0) return;

  galleryFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      galleryFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      galleryItems.forEach(item => {
        const category = item.getAttribute('data-category');
        if (filterValue === 'all' || category === filterValue) {
          item.style.display = 'block';
          setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'scale(1)';
          }, 30);
        } else {
          item.style.opacity = '0';
          item.style.transform = 'scale(0.95)';
          setTimeout(() => {
            item.style.display = 'none';
          }, 200);
        }
      });
    });
  });
}

/* 3. Quick View Modal & Image Lightbox */
function initQuickViewModal() {
  const qvModalEl = document.getElementById('quickViewModal');
  if (!qvModalEl) return;

  const quickViewBtns = document.querySelectorAll('.btn-quick-view');
  const qvModal = new bootstrap.Modal(qvModalEl);
  const modalImg = document.getElementById('qvModalImg');
  const modalTitle = document.getElementById('qvModalTitle');
  const modalCategory = document.getElementById('qvModalCategory');
  const modalDesc = document.getElementById('qvModalDesc');
  const modalSize = document.getElementById('qvModalSize');
  const modalMaterial = document.getElementById('qvModalMaterial');

  quickViewBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const productCard = btn.closest('.product-card');
      if (!productCard) return;

      const title = productCard.querySelector('.product-title')?.innerText || 'Sola Bloom';
      const category = productCard.querySelector('.product-category-name')?.innerText || 'Botanical Art';
      const imgSrc = productCard.querySelector('.product-img-box img')?.getAttribute('src') || '';
      const size = productCard.getAttribute('data-size') || '6cm - 10cm Diameter';
      const material = productCard.getAttribute('data-material') || '100% Raw Tapioca Wood Sola';
      const desc = productCard.getAttribute('data-desc') || 'Masterfully carved by rural artisans using raw tapioca bark shavings. Naturally porous, durable, and compatible with fragrance oil infusion.';

      if (modalTitle) modalTitle.innerText = title;
      if (modalCategory) modalCategory.innerText = category;
      if (modalImg) modalImg.setAttribute('src', imgSrc);
      if (modalSize) modalSize.innerText = size;
      if (modalMaterial) modalMaterial.innerText = material;
      if (modalDesc) modalDesc.innerText = desc;

      qvModal.show();
    });
  });
}

/* 5. Animated Number Counters */
function initCounters() {
  const counters = document.querySelectorAll('.counter-val');
  if (counters.length === 0) return;

  let animated = false;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !animated) {
        animated = true;
        counters.forEach(counter => {
          const target = +counter.getAttribute('data-target') || 0;
          const duration = 1800;
          const stepTime = 20;
          const totalSteps = duration / stepTime;
          const increment = target / totalSteps;
          let current = 0;

          const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
              counter.innerText = target.toLocaleString();
              clearInterval(timer);
            } else {
              counter.innerText = Math.floor(current).toLocaleString();
            }
          }, stepTime);
        });
      }
    });
  }, { threshold: 0.2 });

  const counterSection = document.querySelector('.story-section, .counter-trigger-section, .inner-hero-section');
  if (counterSection) {
    observer.observe(counterSection);
  }
}

/* 6. Gallery Lightbox Zoom */
function initGalleryZoom() {
  const lightboxModalEl = document.getElementById('galleryLightboxModal');
  if (!lightboxModalEl) return;

  const galleryItems = document.querySelectorAll('.gallery-item');
  const lightboxModal = new bootstrap.Modal(lightboxModalEl);
  const lightboxImg = document.getElementById('lightboxModalImg');

  galleryItems.forEach(item => {
    item.addEventListener('click', () => {
      const img = item.querySelector('img');
      if (!img) return;
      if (lightboxImg) lightboxImg.setAttribute('src', img.getAttribute('src'));
      lightboxModal.show();
    });
  });
}

/* 7. Mobile Navigation Drawer Handling */
function initMobileNav() {
  const mobileLinks = document.querySelectorAll('#mobileNavDrawer .nav-link, #mobileNavDrawer a');
  const offcanvasElem = document.getElementById('mobileNavDrawer');
  if (offcanvasElem) {
    const offcanvas = bootstrap.Offcanvas.getOrCreateInstance(offcanvasElem);
    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        offcanvas.hide();
      });
    });
  }
}

/* 8. Toast Feedback Utility */
function showToast(message, type = 'success') {
  let toastContainer = document.querySelector('.toast-container-custom');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container-custom';
    document.body.appendChild(toastContainer);
  }

  const isError = type === 'error';
  const iconHtml = isError
    ? '<i class="fa-solid fa-circle-exclamation text-danger me-2"></i>'
    : '<i class="fa-solid fa-circle-check text-success me-2"></i>';

  const toast = document.createElement('div');
  toast.className = 'toast-custom';
  toast.innerHTML = `${iconHtml}<span>${message}</span>`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.4s ease';
    setTimeout(() => {
      toast.remove();
    }, 400);
  }, 4500);
}
