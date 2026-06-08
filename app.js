/* ═══════════════════════════════════════════════
   CAROUSEL GENERATOR — APP LOGIC v5
   ═══════════════════════════════════════════════ */

// ——— STATE ———
let state = {
  activeTab: 'text', // 'text' or 'showcase'
  currentSlideIndex: 0,
  settings: {
    handle: '@yourusername',
    accentColor: '#C0421B',
    showcaseBgImage: '', // Global background image for showcase slides
    creatorName: 'Your Name',
    creatorTitle: 'Product Designer',
    contactText: 'contact@yourdomain.com',
    avatarImage: ''
  },
  slides: [], // Active pointer
  textSlides: [],
  showcaseSlides: [],
  remixSlides: [],
  remixGenerated: false
};

let currentPreviewScale = 0.4;
let dragState = null;
let selectedImageId = null;
let dragSourceIndex = null;
let remixImages = [];

// ——— FONTS LIST ———
const FONTS = [
  { group: 'Sans-Serif', fonts: ['Inter', 'Montserrat', 'Open Sans', 'Plus Jakarta Sans', 'Roboto', 'Lato', 'Poppins', 'Oswald', 'Roboto Condensed', 'Work Sans', 'Rubik', 'Jost', 'Syne', 'Outfit'] },
  { group: 'Serif', fonts: ['Playfair Display', 'Cinzel', 'Lora', 'Merriweather', 'PT Serif', 'Noto Serif'] },
  { group: 'Display / Custom Matches', fonts: ['MuseoModerno', 'Syncopate', 'Orbitron', 'Teko', 'Anton', 'Righteous', 'Bebas Neue'] },
  { group: 'Handwriting', fonts: ['Pacifico', 'Dancing Script', 'Caveat'] },
  { group: 'System / Web-Safe', fonts: ['Arial', 'Arial Black', 'Helvetica', 'Times New Roman', 'Courier New'] }
];

function generateFontSelect(selectedFont, onChangeCode) {
  let html = `<select class="input" onchange="${onChangeCode}" style="font-family:'${selectedFont}'">`;
  FONTS.forEach(g => {
    html += `<optgroup label="${g.group}">`;
    g.fonts.forEach(f => {
      const sel = f === selectedFont ? 'selected' : '';
      html += `<option value="${f}" ${sel} style="font-family:'${f}'">${f}</option>`;
    });
    html += `</optgroup>`;
  });
  html += `</select>`;
  return html;
}

// ——— SLIDE DEFAULTS (TEXT & LIST) ———
const SLIDE_DEFAULTS = {
  theme: 'light',
  categoryTag: 'SECTION',
  stepLabel: '',
  heading: 'Your heading {here}.',
  subtitle: 'Your subtitle goes here.',
  bodyText: '',
  itemStyle: 'numbered',
  items: [],
  callout: '',
  ctaButton: '',
  sectionLabel: '',
  arrowItems: [],
  swipeIndicator: false,
  // Typography
  headingSize: 84,
  bodySize: 20,
  fontHeading: 'Playfair Display',
  fontSubtitle: 'Inter',
  fontBody: 'Inter',
  fontList: 'Inter',
  // Spacing (Margins)
  spaceHeading: 24,
  spaceSubtitle: 28,
  spaceBody: 32,
  spaceItems: 28,
  spaceCallout: 20,
  spaceCta: 16,
  // Layout
  textAlign: 'left',
  verticalAlign: 'top',
  paddingX: 56,
  paddingY: 48,
  // Toggles
  showHeaderLine: true,
  showSectionDivider: true,
  showWatermark: true,
  showHandle: true,
  // Background Overrides
  bgType: 'default', // 'default', 'solid', 'custom'
  bgCustomSrc: '',
  bgColor: '#fffef8',
  bgBlur: 0,
  bgOverlay: 0,
  // Images
  images: [],
};

// --- IMAGE COMPRESSION UTILITY ---
function compressImage(file, maxWidth = 1080, maxHeight = 1080, quality = 0.6) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = function(event) {
      const img = new Image();
      img.onload = function() {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function compressBase64Image(base64Str, maxWidth = 800, maxHeight = 800, quality = 0.5) {
  return new Promise((resolve) => {
    if (!base64Str || !base64Str.startsWith('data:image/')) return resolve(base64Str);
    if (base64Str.length < 50000) return resolve(base64Str); // Already small enough

    const img = new Image();
    img.onload = function() {
      let width = img.width;
      let height = img.height;
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/webp', quality));
    };
    img.onerror = () => resolve(base64Str);
    img.src = base64Str;
  });
}

let isCleaningStorage = false;
async function autoCleanStorage() {
  if (isCleaningStorage) return;
  isCleaningStorage = true;
  console.log("Auto-cleaning storage to free up space...");
  
  let projects = window.carouselProjects || [];
  let spaceSaved = false;
  
  for (let proj of projects) {
    let projData = localStorage.getItem('carousel_project_' + proj.id);
    if (!projData) continue;
    try {
      let projState = JSON.parse(projData);
      let changed = false;
      
      if (projState.settings) {
        for (let key of ['avatarImage', 'showcaseBgImage', 'contactAvatar']) {
           if (projState.settings[key] && projState.settings[key].startsWith('data:image/')) {
             let newB64 = await compressBase64Image(projState.settings[key], 600, 600, 0.5);
             if (newB64.length < projState.settings[key].length) {
                projState.settings[key] = newB64;
                changed = true;
             }
           }
        }
      }
      
      
      const allSlideArrays = [
        projState.slides, projState.textSlides, projState.showcaseSlides, projState.remixSlides
      ].filter(arr => Array.isArray(arr));
      
      for (let slideArr of allSlideArrays) {
        for (let s of slideArr) {
          for (let key of ['bgCustomSrc', 'coverImage', 'mediaSrc', 'logoSrc', 'followAvatar']) {
            if (s[key] && typeof s[key] === 'string' && s[key].startsWith('data:image/')) {
               let newB64 = await compressBase64Image(s[key], 800, 800, 0.5);
               if (newB64.length < s[key].length) {
                 s[key] = newB64;
                 changed = true;
               }
            }
          }
        }
      }
      
      if (changed) {
        localStorage.setItem('carousel_project_' + proj.id, JSON.stringify(projState));
        spaceSaved = true;
      }
    } catch(e) {
      console.error("Error compressing project", proj.id, e);
    }
  }
  
  isCleaningStorage = false;
  if (spaceSaved) {
    showToast("Storage optimized! Background image compression complete.", "success", 4000);
    // Force one save of current state to ensure it writes now that there is space
    if (window.activeProjectId) {
      try {
        localStorage.setItem('carousel_project_' + window.activeProjectId, JSON.stringify(state));
      } catch(e) {}
    }
  }
}
function migrateSlide(slide) {
  const migrated = { ...SLIDE_DEFAULTS, ...slide };
  if (!migrated.images) migrated.images = [];
  if (Array.isArray(migrated.items)) {
    migrated.items = migrated.items.map((it, idx) => {
      if (typeof it === 'string') return { label: String(idx + 1).padStart(2, '0'), text: it };
      return it;
    });
  }
  if (migrated.headingSize === undefined) migrated.headingSize = 84;
  if (migrated.bodySize === undefined) migrated.bodySize = 20;
  if (migrated.textAlign === undefined) migrated.textAlign = 'left';
  if (migrated.verticalAlign === undefined) migrated.verticalAlign = 'top';
  if (migrated.paddingX === undefined) migrated.paddingX = 56;
  if (migrated.paddingY === undefined) migrated.paddingY = 48;
  if (migrated.showHeaderLine === undefined) migrated.showHeaderLine = true;
  if (migrated.showSectionDivider === undefined) migrated.showSectionDivider = true;
  if (migrated.showWatermark === undefined) migrated.showWatermark = true;
  if (migrated.showHandle === undefined) migrated.showHandle = true;
  if (migrated.fontHeading === undefined) migrated.fontHeading = 'Playfair Display';
  if (migrated.fontSubtitle === undefined) migrated.fontSubtitle = 'Inter';
  if (migrated.fontBody === undefined) migrated.fontBody = 'Inter';
  if (migrated.fontList === undefined) migrated.fontList = 'Inter';
  if (migrated.spaceHeading === undefined) migrated.spaceHeading = 24;
  if (migrated.spaceSubtitle === undefined) migrated.spaceSubtitle = 28;
  if (migrated.spaceBody === undefined) migrated.spaceBody = 32;
  if (migrated.spaceItems === undefined) migrated.spaceItems = 28;
  if (migrated.spaceCallout === undefined) migrated.spaceCallout = 20;
  if (migrated.spaceCta === undefined) migrated.spaceCta = 16;
  if (migrated.bgType === undefined) migrated.bgType = 'default';
  if (migrated.bgColor === undefined) migrated.bgColor = '#fffef8';
  if (migrated.bgBlur === undefined) migrated.bgBlur = 0;
  if (migrated.bgOverlay === undefined) migrated.bgOverlay = 0;
  return migrated;
}

// ——— SLIDE DEFAULTS (SHOWCASE) ———
const SHOWCASE_SLIDE_DEFAULTS = {
  slideType: 'resource', // 'cover', 'resource', 'engagement'
  theme: 'light', // 'light' or 'dark'
  
  // Cover specifics
  coverHeading: 'A catchy hook {here}',
  coverImage: '',
  
  // Shared & Resource specifics
  categoryTag: 'Best Resources For Framer',
  stepLabel: '',
  title: 'Framer University',
  logoSrc: '', 
  logoSize: 110,
  mediaType: 'image', // 'image' or 'video'
  mediaSrc: '', 
  linkText: 'youtube.com/@framer.university',
  linkBgColor: '#fffef8',
  linkTextColor: '#000000',
  frameStyle: 'safari', // 'safari', 'iphone', 'glass', 'none'
  mockupWidth: 320, // for iPhone mockup width
  aspectRatio: '1.6', // '1.77', '1.6', '1.33', '1.0'
  
  // Spacing & Layout
  headingSize: 42,
  bodySize: 18,
  spaceHeading: 28,
  spaceLogo: 36,
  spaceMockup: 35,
  paddingX: 56,
  paddingY: 48,
  bgType: 'global', // 'global', 'custom', 'solid', 'gradient', 'default'
  bgCustomSrc: '',
  bgColor: '#f1e5cb',
  bgBlur: 0,
  bgOverlay: 0,
  fontHeading: 'Outfit',
  fontBody: 'Inter',
  showHandle: true,
  swipeIndicator: true,
  swipeText: 'Swipe',
  
  // Engagement type overrides
  engagementButtons: [
    { type: 'like', text: 'Like' },
    { type: 'comment', text: 'Comment' },
    { type: 'share', text: 'Share' }
  ],
  followAvatar: '',
  followText: 'Follow me for more design insights'
};

function migrateShowcaseSlide(slide) {
  const migrated = { ...SHOWCASE_SLIDE_DEFAULTS, ...slide };
  
  // backward compatibility for old engagement
  if (slide.isEngagement) migrated.slideType = 'engagement';
  else if (!migrated.slideType) migrated.slideType = 'resource';

  // Ensure arrays and objects exist
  if (migrated.engagementButtons === undefined) {
    migrated.engagementButtons = [
      { type: 'like', text: 'Like' },
      { type: 'comment', text: 'Comment' },
      { type: 'share', text: 'Share' }
    ];
  }
  
  return migrated;
}


// ——— DEFAULT CAROUSELS ———
function getDefaultCarousel() {
  return [
    {
      theme: 'light', categoryTag: 'SEO GUIDE', stepLabel: '',
      heading: 'The complete {SEO} system for new businesses.',
      subtitle: '7 steps to rank on Google \u2014 without paid ads or an agency.',
      bodyText: '', itemStyle: 'numbered', items: [], callout: '', ctaButton: '',
      sectionLabel: '', arrowItems: [], swipeIndicator: true,
      headingSize: 88, bodySize: 22, textAlign: 'left', verticalAlign: 'center',
      paddingX: 56, paddingY: 48, showHeaderLine: true, showSectionDivider: true,
      showWatermark: true, showHandle: true, images: [], bgType: 'default',
    },
    {
      theme: 'light', categoryTag: 'FOUNDATIONS', stepLabel: 'STEP 01',
      heading: 'Start with {keyword} research.',
      subtitle: 'Stop guessing. Start with data.', bodyText: '',
      itemStyle: 'numbered',
      items: [
        { label: '01', text: "Use Google\u2019s \u2018People also ask\u2019 for question ideas" },
        { label: '02', text: 'Check competitor pages with Ubersuggest (free tier)' },
        { label: '03', text: 'Target long-tail keywords \u2014 less competition, higher intent' },
        { label: '04', text: 'Map one primary keyword per page' },
      ],
      callout: 'One well-targeted keyword can drive thousands of visitors monthly. Don\u2019t skip this step.',
      ctaButton: 'Research first. Write second.', sectionLabel: '', arrowItems: [], swipeIndicator: false,
      headingSize: 84, bodySize: 20, textAlign: 'left', verticalAlign: 'top',
      paddingX: 56, paddingY: 48, showHeaderLine: true, showSectionDivider: true,
      showWatermark: true, showHandle: true, images: [], bgType: 'default',
    },
    {
      theme: 'accent', categoryTag: 'FREE GUIDE', stepLabel: 'AUTOMATION 10',
      heading: "That\u2019s the full system. Now go {execute}.",
      subtitle: '',
      bodyText: "If this helped you \u2014 comment GUIDE below. I\u2019ll send you the complete step-by-step PDF with tools, templates and a 90-day action plan. No email needed.",
      itemStyle: 'numbered', items: [], callout: '',
      ctaButton: 'Comment "GUIDE" to get the PDF',
      sectionLabel: "WHAT\u2019S INSIDE THE PDF",
      arrowItems: [
        '90-day action plan \u2014 week by week',
        'All 7 steps with tool links + templates',
        'Keyword research worksheet',
        'On-page SEO checklist per page',
        'Backlink tracker + outreach templates',
      ],
      swipeIndicator: false,
      headingSize: 84, bodySize: 22, textAlign: 'left', verticalAlign: 'top',
      paddingX: 56, paddingY: 48, showHeaderLine: true, showSectionDivider: true,
      showWatermark: false, showHandle: true, images: [], bgType: 'default',
    },
  ];
}

function getDefaultShowcaseCarousel() {
  return [
    {
      slideType: 'cover', theme: 'light', 
      coverHeading: 'My favorite {resources} for web designers.',
      coverImage: '', categoryTag: '', stepLabel: '',
      bgType: 'default', fontHeading: 'Outfit', fontBody: 'Inter',
      headingSize: 64, paddingX: 56, paddingY: 48, swipeIndicator: true, swipeText: 'Swipe', showHandle: true
    },
    {
      slideType: 'resource', theme: 'light', categoryTag: 'Best Resources For Framer', stepLabel: '01',
      title: 'Framer University', logoSrc: '', logoSize: 110,
      mediaType: 'image', mediaSrc: '', frameStyle: 'safari', mockupWidth: 320, aspectRatio: '1.6',
      linkText: 'youtube.com/@framer.university', linkBgColor: '#fffef8', linkTextColor: '#000000',
      headingSize: 42, bodySize: 18, spaceHeading: 28, spaceLogo: 36, spaceMockup: 35,
      paddingX: 56, paddingY: 48, bgType: 'default', bgColor: '#f1e5cb',
      fontHeading: 'Outfit', fontBody: 'Inter', showHandle: true, swipeIndicator: true, swipeText: 'Swipe'
    },
    {
      slideType: 'engagement', theme: 'dark', categoryTag: '', stepLabel: '',
      title: 'Found This Useful?', logoSrc: '', logoSize: 110,
      headingSize: 64, bodySize: 18, spaceHeading: 28, spaceLogo: 36, spaceMockup: 35,
      paddingX: 56, paddingY: 48, bgType: 'default', bgColor: '#f1e5cb',
      fontHeading: 'Outfit', fontBody: 'Inter', showHandle: true, swipeIndicator: false, swipeText: 'Swipe',
      engagementButtons: [
        { type: 'like', text: 'Like' },
        { type: 'comment', text: 'Comment' },
        { type: 'share', text: 'Share' }
      ],
      followAvatar: '', followText: 'Follow me for more design insights'
    }
  ];
}


// ——— DOM ———
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
let dom = {};

function cacheDom() {
  dom = {
    slideList: $('#slideList'),
    slideCountBadge: $('#slideCountBadge'),
    previewWrapper: $('#previewWrapper'),
    previewContainer: $('#previewContainer'),
    slideIndicator: $('#slideIndicator'),
    editorBody: $('#editorBody'),
    renderContainer: $('#renderContainer'),
    toastContainer: $('#toastContainer'),
    loadingOverlay: $('#loadingOverlay'),
    loadingText: $('#loadingText'),
    handleInput: $('#handleInput'),
    accentColorInput: $('#accentColorInput'),
    accentColorLabel: $('#accentColorLabel'),
    creatorNameInput: $('#creatorNameInput'),
    creatorTitleInput: $('#creatorTitleInput'),
    contactTextInput: $('#contactTextInput'),
    avatarImageInput: $('#avatarImageInput'),
    clearAvatarBtn: $('#clearAvatarBtn'),
  };
}


// ——— INITIALIZATION ———
document.addEventListener('DOMContentLoaded', () => {
  cacheDom();
  loadState();
  bindGlobalEvents();
  renderAll();
  handlePreviewResize();
  window.addEventListener('resize', handlePreviewResize);
  window.addEventListener('beforeunload', () => { saveState(true); });
});


window.carouselProjects = [];
window.activeProjectId = null;

function generateId() {
  return 'proj_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
}

function loadProjects() {
  try {
    const saved = localStorage.getItem('carousel_projects');
    if (saved) {
      window.carouselProjects = JSON.parse(saved);
    }
  } catch(e) {
    console.error("Failed to load projects", e);
    window.carouselProjects = [];
  }
}

function saveProjectsList() {
  try {
    localStorage.setItem('carousel_projects', JSON.stringify(window.carouselProjects));
  } catch(e) {
    console.warn("Failed to save projects list", e);
  }
}

function loadState() {
  loadProjects();

  let targetProjectId = null;
  
  if (window.carouselProjects.length === 0) {
    // Check for legacy state
    const legacySaved = localStorage.getItem('carousel_generator_state_v5');
    targetProjectId = generateId();
    
    if (legacySaved) {
      // Migrate legacy state
      localStorage.setItem('carousel_project_' + targetProjectId, legacySaved);
      window.carouselProjects.push({
        id: targetProjectId,
        name: 'Legacy Project',
        pinned: false,
        lastModified: Date.now()
      });
    } else {
      // Create fresh default project
      const freshState = {
        textSlides: getDefaultCarousel(),
        showcaseSlides: getDefaultShowcaseCarousel(),
        remixSlides: [],
        activeTab: 'text',
        settings: { handle: '@yourusername', accentColor: '#C0421B', showcaseBgImage: '', creatorName: 'Your Name', creatorTitle: 'Product Designer', contactText: 'contact@yourdomain.com', avatarImage: '' }
      };
      localStorage.setItem('carousel_project_' + targetProjectId, JSON.stringify(freshState));
      window.carouselProjects.push({
        id: targetProjectId,
        name: 'Untitled Project',
        pinned: false,
        lastModified: Date.now()
      });
    }
    saveProjectsList();
  } else {
    // Sort projects: pinned first, then by last modified
    window.carouselProjects.sort((a, b) => {
      if (a.pinned === b.pinned) return b.lastModified - a.lastModified;
      return a.pinned ? -1 : 1;
    });
    // Load the most recent one
    targetProjectId = localStorage.getItem('carousel_active_project');
    if (!targetProjectId || !window.carouselProjects.find(p => p.id === targetProjectId)) {
      targetProjectId = window.carouselProjects[0].id;
    }
  }

  loadProjectState(targetProjectId);
}

function loadProjectState(projectId) {
  window.activeProjectId = projectId;
  localStorage.setItem('carousel_active_project', projectId);
  
  try {
    const saved = localStorage.getItem('carousel_project_' + projectId);
    let loaded = null;
    if (saved) {
      try { loaded = JSON.parse(saved); } catch (e) {}
    }

    if (loaded && typeof loaded === 'object') {
      state.activeTab = loaded.activeTab || 'text';
      state.settings = { 
        handle: '@yourusername',
        accentColor: '#C0421B',
        showcaseBgImage: '',
        creatorName: 'Your Name',
        creatorTitle: 'Product Designer',
        contactText: 'contact@yourdomain.com',
        avatarImage: '',
        ...(loaded.settings || {})
      };
      
      // Migrate text slides safely
      if (Array.isArray(loaded.textSlides)) {
        state.textSlides = loaded.textSlides.map(s => s ? migrateSlide(s) : migrateSlide({}));
      } else if (Array.isArray(loaded.slides) && state.activeTab === 'text') {
        state.textSlides = loaded.slides.map(s => s ? migrateSlide(s) : migrateSlide({}));
      } else {
        state.textSlides = getDefaultCarousel();
      }

      // Migrate showcase slides safely
      if (Array.isArray(loaded.showcaseSlides)) {
        state.showcaseSlides = loaded.showcaseSlides.map(s => s ? migrateShowcaseSlide(s) : migrateShowcaseSlide({}));
      } else if (Array.isArray(loaded.slides) && state.activeTab === 'showcase') {
        state.showcaseSlides = loaded.slides.map(s => s ? migrateShowcaseSlide(s) : migrateShowcaseSlide({}));
      } else {
        state.showcaseSlides = getDefaultShowcaseCarousel();
      }

      state.remixGenerated = loaded.remixGenerated || false;
      if (Array.isArray(loaded.remixSlides)) {
        state.remixSlides = loaded.remixSlides.map(s => s ? migrateSlide(s) : migrateSlide({}));
      } else {
        state.remixSlides = [];
      }
    } else {
      throw new Error("Invalid state object");
    }
  } catch (err) {
    console.error('Project load error, resetting to defaults:', err);
    state.textSlides = getDefaultCarousel();
    state.showcaseSlides = getDefaultShowcaseCarousel();
    state.activeTab = 'text';
    state.settings = {
      handle: '@yourusername',
      accentColor: '#C0421B',
      showcaseBgImage: '',
      creatorName: 'Your Name',
      creatorTitle: 'Product Designer',
      contactText: 'contact@yourdomain.com',
      avatarImage: ''
    };
  }

  state.slides = state.activeTab === 'showcase' ? state.showcaseSlides : (state.activeTab === 'remix' ? state.remixSlides : state.textSlides);
  
  dom.handleInput.value = state.settings.handle || '@yourusername';
  dom.accentColorInput.value = state.settings.accentColor || '#C0421B';
  dom.accentColorLabel.textContent = dom.accentColorInput.value;
  if(dom.creatorNameInput) dom.creatorNameInput.value = state.settings.creatorName || 'Your Name';
  if(dom.creatorTitleInput) dom.creatorTitleInput.value = state.settings.creatorTitle || 'Product Designer';
  if(dom.contactTextInput) dom.contactTextInput.value = state.settings.contactText || 'contact@yourdomain.com';
  if(dom.clearAvatarBtn && state.settings.avatarImage) dom.clearAvatarBtn.style.display = 'inline-flex';

  const btnText = $('#tabTextBtn');
  const btnShowcase = $('#tabShowcaseBtn');
  const btnRemix = $('#tabRemixBtn');
  if (btnText && btnShowcase && btnRemix) {
    btnText.classList.toggle('active', state.activeTab === 'text');
    btnShowcase.classList.toggle('active', state.activeTab === 'showcase');
    btnRemix.classList.toggle('active', state.activeTab === 'remix');
  }

  const globalBgDiv = $('#globalBgSetting');
  if (globalBgDiv) {
    globalBgDiv.style.display = state.activeTab === 'showcase' ? 'block' : 'none';
  }

  updateAccentColor();
  updateGlobalBgButtons();

  if (state.activeTab === 'remix' && !state.remixGenerated) {
    if ($('#sidebar')) $('#sidebar').style.display = 'none';
    if ($('#previewSection')) $('#previewSection').style.display = 'none';
    if ($('#editorPanel')) $('#editorPanel').style.display = 'none';
    if ($('#remixOverlay')) $('#remixOverlay').style.display = 'flex';
  } else {
    if ($('#sidebar')) $('#sidebar').style.display = 'flex';
    if ($('#previewSection')) $('#previewSection').style.display = 'flex';
    if ($('#editorPanel')) $('#editorPanel').style.display = 'flex';
    if ($('#remixOverlay')) $('#remixOverlay').style.display = 'none';
  }

  const remixReupload = $('#remixReuploadSection');
  if (remixReupload) {
    remixReupload.style.display = (state.activeTab === 'remix' && state.remixGenerated) ? 'flex' : 'none';
  }
  
  // Reset undo/redo for new project
  undoStack = [];
  redoStack = [];
  isUndoRedoOperation = false;
  
  // Push initial state to undo stack
  saveState(true);
  
  // Refresh sidebar
  if (typeof renderProjectsSidebar === 'function') {
    renderProjectsSidebar();
  }
}

// ——— PROJECT MANAGEMENT ———
function formatDate(ms) {
  const date = new Date(ms);
  const now = new Date();
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today, ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString();
}

window.renderProjectsSidebar = function() {
  const container = document.getElementById('projectsList');
  if (!container) return;
  
  // Sort: pinned first, then last modified
  window.carouselProjects.sort((a, b) => {
    if (a.pinned === b.pinned) return b.lastModified - a.lastModified;
    return a.pinned ? -1 : 1;
  });

  container.innerHTML = window.carouselProjects.map(proj => {
    const isActive = proj.id === window.activeProjectId;
    return `
      <div class="project-item ${isActive ? 'active' : ''}" onclick="if(!event.target.closest('.project-item-menu-btn') && !event.target.closest('.project-menu-dropdown')) switchProject('${proj.id}')">
        <div class="project-item-info">
          <div class="project-item-name">
            ${proj.pinned ? '📌' : ''} ${proj.name}
          </div>
          <div class="project-item-date">${formatDate(proj.lastModified)}</div>
        </div>
        <button class="project-item-menu-btn" onclick="toggleProjectMenu(event, '${proj.id}')" title="Options">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
        </button>
      </div>
    `;
  }).join('');
}

function handleDragEnd(e) {
  dragSourceIndex = null;
  document.querySelectorAll('.slide-list-item').forEach(el => el.classList.remove('drag-over'));
}

window.handleSlideContextMenu = function(e, slideIdx) {
  e.preventDefault();
  contextMenuTargetSlide = slideIdx;
  
  const menu = document.getElementById('slideContextMenu');
  menu.style.display = 'block';
  
  let x = e.clientX;
  let y = e.clientY;
  if (x + menu.offsetWidth > window.innerWidth) x = window.innerWidth - menu.offsetWidth;
  if (y + menu.offsetHeight > window.innerHeight) y = window.innerHeight - menu.offsetHeight;
  
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  
  document.getElementById('pasteStyleMenuItem').classList.toggle('disabled', !copiedStyle);
  document.getElementById('pasteLayoutMenuItem').classList.toggle('disabled', !copiedLayout);
};

document.addEventListener('click', (e) => {
  const menu = document.getElementById('slideContextMenu');
  if (menu && menu.style.display === 'block') {
    menu.style.display = 'none';
  }
});

window.handleContextAction = function(action) {
  if (contextMenuTargetSlide === -1) return;
  const slide = state.slides[contextMenuTargetSlide];
  
  const STYLE_KEYS = ['theme', 'bgType', 'bgColor', 'bgCustomSrc', 'bgBlur', 'bgOverlay', 'bgNoise', 'fontHeading', 'fontSubtitle', 'fontBody', 'fontList', 'showWatermark', 'showHandle', 'showHeaderLine', 'showSectionDivider', 'textEffect'];
  const LAYOUT_KEYS = ['slideType', 'paddingX', 'paddingY', 'headingSize', 'bodySize', 'spaceHeading', 'spaceSubtitle', 'spaceBody', 'spaceItems', 'spaceCallout', 'spaceCta', 'textAlign', 'verticalAlign', 'itemStyle', 'aspectRatio', 'mockupWidth', 'frameStyle', 'spaceLogo', 'spaceMockup'];
  
  if (action === 'copyStyle') {
    copiedStyle = {};
    STYLE_KEYS.forEach(k => { if (slide[k] !== undefined) copiedStyle[k] = slide[k]; });
    showToast('Page style copied', 'success');
  } 
  else if (action === 'pasteStyle') {
    if (copiedStyle) {
      STYLE_KEYS.forEach(k => { if (copiedStyle[k] !== undefined) slide[k] = copiedStyle[k]; });
      saveState(); renderAll(); showToast('Page style pasted', 'success');
    }
  }
  else if (action === 'copyLayout') {
    copiedLayout = {};
    LAYOUT_KEYS.forEach(k => { if (slide[k] !== undefined) copiedLayout[k] = slide[k]; });
    showToast('Layout copied', 'success');
  }
  else if (action === 'pasteLayout') {
    if (copiedLayout) {
      LAYOUT_KEYS.forEach(k => { if (copiedLayout[k] !== undefined) slide[k] = copiedLayout[k]; });
      saveState(); renderAll(); showToast('Layout pasted', 'success');
    }
  }
  else if (action === 'duplicate') {
    const newSlide = JSON.parse(JSON.stringify(slide));
    newSlide.id = generateId();
    state.slides.splice(contextMenuTargetSlide + 1, 0, newSlide);
    saveState();
    selectSlide(contextMenuTargetSlide + 1);
    showToast('Slide duplicated', 'success');
  }
  else if (action === 'addEmpty') {
    const newSlide = JSON.parse(JSON.stringify(slide));
    newSlide.id = generateId();
    newSlide.heading = '';
    newSlide.coverHeading = '';
    newSlide.title = '';
    newSlide.subtitle = '';
    newSlide.bodyText = '';
    newSlide.callout = '';
    newSlide.ctaButton = '';
    newSlide.items = [];
    newSlide.images = [];
    newSlide.mediaSrc = '';
    newSlide.logoSrc = '';
    newSlide.contactText = '';
    newSlide.contactHandle = '';
    newSlide.categoryTag = '';
    newSlide.stepLabel = '';
    
    state.slides.splice(contextMenuTargetSlide + 1, 0, newSlide);
    saveState();
    selectSlide(contextMenuTargetSlide + 1);
    showToast('Empty slide added', 'success');
  }
  
  document.getElementById('slideContextMenu').style.display = 'none';
};

function closeAllProjectMenus() {
  document.querySelectorAll('.project-menu-dropdown').forEach(el => {
    if (el.id !== 'newProjectMenu') el.remove();
  });
  const newProjMenu = document.getElementById('newProjectMenu');
  if (newProjMenu) newProjMenu.style.display = 'none';
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.project-item-menu-btn') && !e.target.closest('.project-menu-dropdown') && !e.target.closest('[onclick="toggleNewProjectMenu(event)"]')) {
    closeAllProjectMenus();
  }
});

window.toggleNewProjectMenu = function(e) {
  e.stopPropagation();
  closeAllProjectMenus();
  const menu = document.getElementById('newProjectMenu');
  if (menu) {
    menu.style.display = menu.style.display === 'none' ? 'flex' : 'none';
  }
}

window.toggleProjectMenu = function(e, projectId) {
  e.stopPropagation();
  closeAllProjectMenus();
  
  const btn = e.currentTarget;
  const projectItem = btn.closest('.project-item');
  const proj = window.carouselProjects.find(p => p.id === projectId);
  if (!proj) return;

  const dropdown = document.createElement('div');
  dropdown.className = 'project-menu-dropdown';
  dropdown.innerHTML = `
    <button class="project-menu-item" onclick="renameProject('${projectId}')">✏️ Rename</button>
    <button class="project-menu-item" onclick="togglePinProject('${projectId}')">${proj.pinned ? '📍 Unpin' : '📌 Pin'}</button>
    <button class="project-menu-item danger" onclick="deleteProject('${projectId}')">🗑️ Delete</button>
  `;
  
  projectItem.appendChild(dropdown);
}

window.createNewProject = function(template = 'seo') {
  closeAllProjectMenus();
  const id = generateId();
  
  let initialSlides = [];
  if (template === 'blank') {
    initialSlides = [
      {
        theme: 'light', categoryTag: '', stepLabel: '',
        heading: 'Your Title Here',
        subtitle: 'Add a subtitle', bodyText: 'Body content goes here',
        itemStyle: 'numbered', items: [], callout: '', ctaButton: '',
        sectionLabel: '', arrowItems: [], swipeIndicator: true,
        headingSize: 88, bodySize: 22, textAlign: 'left', verticalAlign: 'center',
        paddingX: 56, paddingY: 48, showHeaderLine: true, showSectionDivider: true,
        showWatermark: true, showHandle: true, images: [], bgType: 'default',
      }
    ];
  } else if (template === 'case_study') {
    initialSlides = [
      {
        theme: 'accent', categoryTag: 'CASE STUDY', stepLabel: '',
        heading: 'How we grew by {300%} in just 6 months.',
        subtitle: 'A behind-the-scenes look at the strategy that actually worked.', bodyText: '',
        itemStyle: 'arrow', items: [], callout: '', ctaButton: '',
        sectionLabel: '', arrowItems: [], swipeIndicator: true,
        headingSize: 80, bodySize: 20, textAlign: 'left', verticalAlign: 'center',
        paddingX: 56, paddingY: 48, showHeaderLine: true, showSectionDivider: true,
        showWatermark: true, showHandle: true, images: [], bgType: 'default',
      },
      {
        theme: 'light', categoryTag: 'THE PROBLEM', stepLabel: 'PART 01',
        heading: 'We were doing everything {wrong}.',
        subtitle: '', bodyText: 'Before we found the winning strategy, our metrics were completely stagnant. We realized our primary mistake was focusing on quantity over quality.',
        itemStyle: 'arrow', items: ['Posting 5 times a day', 'Using engagement pods', 'Ignoring analytics'], callout: 'Vanity metrics do not pay the bills.', ctaButton: '',
        sectionLabel: '', arrowItems: [], swipeIndicator: false,
        headingSize: 80, bodySize: 20, textAlign: 'left', verticalAlign: 'top',
        paddingX: 56, paddingY: 48, showHeaderLine: true, showSectionDivider: true,
        showWatermark: true, showHandle: true, images: [], bgType: 'default',
      }
    ];
  } else {
    // default seo
    initialSlides = getDefaultCarousel();
  }
  
  const freshState = {
    textSlides: initialSlides,
    showcaseSlides: getDefaultShowcaseCarousel(),
    remixSlides: [],
    activeTab: 'text',
    settings: { handle: '@yourusername', accentColor: '#C0421B', showcaseBgImage: '', creatorName: 'Your Name', creatorTitle: 'Product Designer', contactText: 'contact@yourdomain.com', avatarImage: '' }
  };
  localStorage.setItem('carousel_project_' + id, JSON.stringify(freshState));
  
  const nameMap = { 'blank': 'Blank Canvas', 'seo': 'SEO Guide', 'case_study': 'Case Study' };
  window.carouselProjects.push({
    id: id,
    name: nameMap[template] + ' ' + (window.carouselProjects.length + 1),
    pinned: false,
    lastModified: Date.now()
  });
  saveProjectsList();
  
  // force save current before switching
  saveState(true);
  
  loadProjectState(id);
  renderAll();
  showToast("New project created", "success");
};

window.manualSaveProgress = function() {
    saveState(true);
    
    // Visual button feedback
    const btn = document.getElementById('manualSaveBtn');
    const text = document.getElementById('manualSaveText');
    const icon = document.getElementById('manualSaveIcon');
    
    if (btn && text) {
      btn.classList.add('saved-state');
      text.innerText = 'Saved \u2713';
      icon.style.display = 'none';
      
      setTimeout(() => {
        btn.classList.remove('saved-state');
        text.innerText = 'Save Progress';
        icon.style.display = 'inline-block';
      }, 2000);
    }
    
    showToast("Progress Saved Successfully!", "success", 2000);
  };
  
window.switchProject = function(id) {
  if (id === window.activeProjectId) return;
  saveState(true); // save current
  loadProjectState(id);
  renderAll();
};

window.renameProject = function(id) {
  closeAllProjectMenus();
  const proj = window.carouselProjects.find(p => p.id === id);
  if (!proj) return;
  
  const newName = prompt("Enter new project name:", proj.name);
  if (newName && newName.trim() !== "") {
    proj.name = newName.trim();
    proj.lastModified = Date.now();
    saveProjectsList();
    renderProjectsSidebar();
  }
};

window.togglePinProject = function(id) {
  closeAllProjectMenus();
  const proj = window.carouselProjects.find(p => p.id === id);
  if (!proj) return;
  
  proj.pinned = !proj.pinned;
  proj.lastModified = Date.now();
  saveProjectsList();
  renderProjectsSidebar();
};

window.deleteProject = function(id) {
  closeAllProjectMenus();
  if (!confirm("Are you sure you want to delete this project? This cannot be undone.")) return;
  
  // Remove from list
  window.carouselProjects = window.carouselProjects.filter(p => p.id !== id);
  saveProjectsList();
  
  // Remove from localStorage
  localStorage.removeItem('carousel_project_' + id);
  
  // If active project deleted, switch to another or create new
  if (id === window.activeProjectId) {
    if (window.carouselProjects.length > 0) {
      switchProject(window.carouselProjects[0].id);
    } else {
      createNewProject();
    }
  } else {
    renderProjectsSidebar();
  }
  showToast("Project deleted", "info");
};


let undoStack = [];
let redoStack = [];
let isUndoRedoOperation = false;
let saveTimeout = null;

function saveState(immediate = false) {
  if (state.activeTab === 'showcase') {
    state.showcaseSlides = state.slides;
  } else if (state.activeTab === 'remix') {
    state.remixSlides = state.slides;
  } else {
    state.textSlides = state.slides;
  }
  
  const performSave = () => {
    const snapshot = JSON.stringify(state);

    try {
      if (window.activeProjectId) {
        localStorage.setItem('carousel_project_' + window.activeProjectId, snapshot);
        
        // Update last modified
        const proj = window.carouselProjects.find(p => p.id === window.activeProjectId);
        if (proj) {
          proj.lastModified = Date.now();
          saveProjectsList();
          
          if (typeof renderProjectsSidebar === 'function') {
             renderProjectsSidebar();
          }
        }
      }
    } catch (e) {
      console.warn('Could not save to localStorage, quota likely exceeded:', e);
      if (e.name === 'QuotaExceededError' || e.code === 22) {
        const now = Date.now();
        if (!window.lastStorageErrorTime || now - window.lastStorageErrorTime > 15000) {
          showToast("Storage Full! Auto-compressing images in background...", "error", 5000);
          window.lastStorageErrorTime = now;
          setTimeout(autoCleanStorage, 100);
        }
      }
    }
    
    if (isUndoRedoOperation) return;

    if (undoStack.length === 0 || undoStack[undoStack.length - 1] !== snapshot) {
      undoStack.push(snapshot);
      if (undoStack.length > 50) undoStack.shift();
      redoStack = [];
      updateUndoRedoUI();
    }
  };

  if (immediate) {
    if(saveTimeout) clearTimeout(saveTimeout);
    performSave();
  } else {
    if(saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(performSave, 500);
  }
}

function undo() {
  if (undoStack.length <= 1) return;
  isUndoRedoOperation = true;
  const currentTab = state.activeTab;
  const currentStateStr = undoStack.pop();
  redoStack.push(currentStateStr);
  const previousStateStr = undoStack[undoStack.length - 1];
  
  state = JSON.parse(previousStateStr);
  state.activeTab = currentTab; // Prevent UI redirect
  
  if (state.activeTab === 'showcase') {
    state.slides = state.showcaseSlides;
  } else if (state.activeTab === 'remix') {
    state.slides = state.remixSlides;
  } else {
    state.slides = state.textSlides;
  }

  saveState(true);
  state.currentSlideIndex = Math.min(state.currentSlideIndex, state.slides.length - 1);
  renderAll();
  updateUndoRedoUI();
  isUndoRedoOperation = false;
}

function redo() {
  if (redoStack.length === 0) return;
  isUndoRedoOperation = true;
  const currentTab = state.activeTab;
  const nextStateStr = redoStack.pop();
  undoStack.push(nextStateStr);
  
  state = JSON.parse(nextStateStr);
  state.activeTab = currentTab; // Prevent UI redirect
  
  if (state.activeTab === 'showcase') {
    state.slides = state.showcaseSlides;
  } else if (state.activeTab === 'remix') {
    state.slides = state.remixSlides;
  } else {
    state.slides = state.textSlides;
  }

  saveState(true);
  state.currentSlideIndex = Math.min(state.currentSlideIndex, state.slides.length - 1);
  renderAll();
  updateUndoRedoUI();
  isUndoRedoOperation = false;
}

function updateUndoRedoUI() {
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  if(undoBtn) undoBtn.disabled = undoStack.length <= 1;
  if(redoBtn) redoBtn.disabled = redoStack.length === 0;
}


// ——— EVENT BINDINGS ———
function bindGlobalEvents() {
  $('#prevSlideBtn').addEventListener('click', () => navigateSlide(-1));
  $('#nextSlideBtn').addEventListener('click', () => navigateSlide(1));
  $('#addSlideBtn').addEventListener('click', addSlide);
  $('#duplicateSlideBtn').addEventListener('click', duplicateSlide);
  $('#deleteSlideBtn').addEventListener('click', deleteSlide);
  $('#downloadSlideBtn').addEventListener('click', () => downloadSlide(state.currentSlideIndex));
  $('#downloadAllBtn').addEventListener('click', downloadAllSlides);

  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  if (undoBtn) undoBtn.addEventListener('click', undo);
  if (redoBtn) redoBtn.addEventListener('click', redo);

  document.addEventListener('keydown', (e) => {
    const isTyping = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.isContentEditable;
    
    // Ctrl+Z / Ctrl+Y — only trigger app-level undo/redo when NOT typing in a text field
    if ((e.ctrlKey || e.metaKey) && !isTyping) {
      if (e.key === 'z' || e.key === 'Z') {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      } else if (e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        redo();
      }
    }
    if (isTyping) return;
    if (e.key === 'ArrowLeft') navigateSlide(-1);
    if (e.key === 'ArrowRight') navigateSlide(1);
    if (e.key === 'Delete' && selectedImageId && state.activeTab !== 'showcase') deleteSelectedImage();
    if (e.key === 'Escape') { selectedImageId = null; renderPreview(); }
  });

  dom.handleInput.addEventListener('input', (e) => {
    state.settings.handle = e.target.value;
    saveState();
    renderPreview();
  });
  
  if (dom.creatorNameInput) {
    dom.creatorNameInput.addEventListener('input', (e) => {
      state.settings.creatorName = e.target.value; saveState(); renderPreview();
    });
  }
  if (dom.creatorTitleInput) {
    dom.creatorTitleInput.addEventListener('input', (e) => {
      state.settings.creatorTitle = e.target.value; saveState(); renderPreview();
    });
  }
  if (dom.contactTextInput) {
    dom.contactTextInput.addEventListener('input', (e) => {
      state.settings.contactText = e.target.value; saveState(); renderPreview();
    });
  }
  if (dom.avatarImageInput) {
    dom.avatarImageInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      compressImage(file, 400, 400, 0.6).then(base64 => {
        state.settings.avatarImage = base64;
        saveState(); renderPreview();
        dom.clearAvatarBtn.style.display = 'inline-flex';
      });
    });
  }
  if (dom.clearAvatarBtn) {
    dom.clearAvatarBtn.addEventListener('click', () => {
      state.settings.avatarImage = '';
      saveState(); renderPreview();
      dom.clearAvatarBtn.style.display = 'none';
      dom.avatarImageInput.value = '';
    });
  }

  dom.accentColorInput.addEventListener('input', (e) => {
    state.settings.accentColor = e.target.value;
    dom.accentColorLabel.textContent = e.target.value.toUpperCase();
    updateAccentColor();
    saveState();
    renderPreview();
    renderSlideList();
  });

  dom.previewWrapper.addEventListener('mousedown', handlePreviewMouseDown);

  dom.previewWrapper.addEventListener('click', (e) => {
    if (state.activeTab === 'showcase') return;
    if (!e.target.closest('.slide-image-wrapper')) {
      selectedImageId = null;
      updateImageSelection();
    }
  });
}

function updateAccentColor() {
  document.documentElement.style.setProperty('--slide-accent', state.settings.accentColor);
}


// ——— NAVIGATION / TAB SWITCHING ———
function navigateSlide(dir) {
  const n = state.currentSlideIndex + dir;
  if (n >= 0 && n < state.slides.length) {
    state.currentSlideIndex = n;
    selectedImageId = null;
    renderAll();
  }
}

function selectSlide(index) {
  state.currentSlideIndex = index;
  selectedImageId = null;
  renderAll();
}

function switchTab(tab) {
  if (state.activeTab === tab) return;

  // Synchronize active slides array
  if (state.activeTab === 'showcase') {
    state.showcaseSlides = state.slides;
  } else if (state.activeTab === 'remix') {
    state.remixSlides = state.slides;
  } else {
    state.textSlides = state.slides;
  }

  state.activeTab = tab;
  state.slides = tab === 'showcase' ? state.showcaseSlides : (tab === 'remix' ? state.remixSlides : state.textSlides);
  state.currentSlideIndex = 0;
  selectedImageId = null;

  const btnText = $('#tabTextBtn');
  const btnShowcase = $('#tabShowcaseBtn');
  const btnRemix = $('#tabRemixBtn');
  if (btnText && btnShowcase && btnRemix) {
    btnText.classList.toggle('active', tab === 'text');
    btnShowcase.classList.toggle('active', tab === 'showcase');
    btnRemix.classList.toggle('active', tab === 'remix');
  }

  const globalBgDiv = $('#globalBgSetting');
  if (globalBgDiv) {
    globalBgDiv.style.display = tab === 'showcase' ? 'block' : 'none';
  }

  if (tab === 'remix' && !state.remixGenerated) {
    $('#sidebar').style.display = 'none';
    $('#previewSection').style.display = 'none';
    $('#editorPanel').style.display = 'none';
    if ($('#remixOverlay')) $('#remixOverlay').style.display = 'flex';
  } else {
    $('#sidebar').style.display = 'flex';
    $('#previewSection').style.display = 'flex';
    $('#editorPanel').style.display = 'flex';
    if ($('#remixOverlay')) $('#remixOverlay').style.display = 'none';
  }

  // Show/hide the re-upload button (only visible on Remix tab when carousel already generated)
  const remixReupload = $('#remixReuploadSection');
  if (remixReupload) {
    remixReupload.style.display = (tab === 'remix' && state.remixGenerated) ? 'block' : 'none';
  }

  saveState();
  renderAll();
  updateGlobalBgButtons();
  
  let tabName = 'Text';
  if (tab === 'showcase') tabName = 'Showcase';
  if (tab === 'remix') tabName = 'Remix';
  showToast(`Switched to ${tabName} Carousel`, 'info');
}

window.showRemixUploader = function(isAppending = false) {
  // Reset remix state if starting fresh
  if (!isAppending) {
    state.remixGenerated = false;
  }
  remixImages = [];
  
  // Clear thumbnails
  const thumbs = document.getElementById('remixThumbnails');
  if (thumbs) thumbs.innerHTML = '';
  
  // Configure generate button
  const genBtn = document.getElementById('remixGenerateBtn');
  if (genBtn) {
    genBtn.style.display = 'none';
    if (isAppending) {
      genBtn.innerText = 'Extract & Append to Sequence';
      genBtn.onclick = () => window.generateRemixCarousel(true);
    } else {
      genBtn.innerText = 'Extract & Clone Carousel';
      genBtn.onclick = () => window.generateRemixCarousel(false);
    }
  }

  // Hide editors, show overlay
  $('#sidebar').style.display = 'none';
  $('#previewSection').style.display = 'none';
  $('#editorPanel').style.display = 'none';
  if ($('#remixOverlay')) $('#remixOverlay').style.display = 'flex';
  
  const remixReupload = $('#remixReuploadSection');
  if (remixReupload) remixReupload.style.display = 'none';

  saveState();
};


// ——— DRAG AND DROP SLIDE REORDERING ———
function handleDragStart(e, index) {
  dragSourceIndex = index;
  e.dataTransfer.effectAllowed = 'move';
  e.target.classList.add('dragging');
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e, targetIndex) {
  e.preventDefault();
  if (dragSourceIndex === null || dragSourceIndex === targetIndex) return;

  const targetSlides = state.activeTab === 'showcase' ? state.showcaseSlides : state.textSlides;
  const draggedSlide = targetSlides.splice(dragSourceIndex, 1)[0];
  targetSlides.splice(targetIndex, 0, draggedSlide);

  state.slides = targetSlides;
  state.currentSlideIndex = targetIndex;
  saveState();
  renderAll();
  showToast('Slide reordered', 'success');
}

function handleDragEnd(e) {
  e.target.classList.remove('dragging');
  dragSourceIndex = null;
}


// ——— SLIDE CRUD ———
function addSlide() {
  let s;
  if (state.activeTab === 'showcase') {
    s = { ...SHOWCASE_SLIDE_DEFAULTS,
      title: 'New Resource',
      categoryTag: 'Best Resources For Framer',
      linkText: 'framer.com',
      isEngagement: false
    };
  } else {
    s = { ...SLIDE_DEFAULTS,
      categoryTag: 'NEW SECTION',
      heading: 'Your heading {here}.',
      subtitle: 'Your subtitle goes here.',
      items: [
        { label: '01', text: 'First point goes here' },
        { label: '02', text: 'Second point goes here' },
        { label: '03', text: 'Third point goes here' },
      ],
      callout: 'Add a supporting insight or takeaway here.',
      ctaButton: 'Your CTA text here.',
      images: [],
    };
  }
  state.slides.push(s);
  state.currentSlideIndex = state.slides.length - 1;
  saveState(); renderAll();
  showToast('Slide added', 'success');
}

function duplicateSlide() {
  if (!state.slides.length) return;
  const copy = JSON.parse(JSON.stringify(state.slides[state.currentSlideIndex]));
  if (state.activeTab !== 'showcase' && copy.images) {
    copy.images = copy.images.map(img => ({ ...img, id: 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5) }));
  }
  state.slides.splice(state.currentSlideIndex + 1, 0, copy);
  state.currentSlideIndex += 1;
  saveState(); renderAll();
  showToast('Slide duplicated', 'success');
}

function deleteSlide() {
  if (state.slides.length <= 1) { showToast('Cannot delete the last slide', 'error'); return; }
  state.slides.splice(state.currentSlideIndex, 1);
  if (state.currentSlideIndex >= state.slides.length) state.currentSlideIndex = state.slides.length - 1;
  saveState(); renderAll();
  showToast('Slide deleted', 'success');
}


// ——— RENDER ALL ———
function renderAll() {
  renderSlideList();
  renderPreview();
  renderEditor();
  dom.slideIndicator.textContent = `${state.currentSlideIndex + 1} / ${state.slides.length}`;
  dom.slideCountBadge.textContent = state.slides.length;
  handlePreviewResize();
}


// ——— RENDER SLIDE LIST ———
function renderSlideList() {
  dom.slideList.innerHTML = state.slides.map((slide, i) => {
    const active = i === state.currentSlideIndex ? 'active' : '';
    const pad = String(i + 1).padStart(2, '0');
    
    let label = '';
    if (state.activeTab === 'showcase') {
      label = (slide.title || 'Untitled').substring(0, 22);
    } else {
      label = slide.heading.replace(/\{|\}/g, '').substring(0, 22);
    }
    
    const type = slide.stepLabel || (i === 0 ? 'HOOK' : 'SLIDE');
    
    return `<div class="slide-list-item ${active}" draggable="true"
      ondragstart="handleDragStart(event, ${i})"
      ondragover="handleDragOver(event)"
      ondrop="handleDrop(event, ${i})"
      ondragend="handleDragEnd(event)"
      onclick="selectSlide(${i})"
      oncontextmenu="handleSlideContextMenu(event, ${i})">
      <div class="slide-thumb theme-${slide.theme}">${pad}</div>
      <div class="slide-info">
        <div class="slide-label">${label}${label.length >= 22 ? '...' : ''}</div>
        <div class="slide-type-label">${type}</div>
      </div>
    </div>`;
  }).join('');
}


// ——— RENDER PREVIEW ———
function renderPreview() {
  if (!state.slides.length) {
    dom.previewWrapper.innerHTML = '<p style="color:#52525b;padding:40px;">No slides. Add one.</p>';
    return;
  }
  const slide = state.slides[state.currentSlideIndex];
  dom.previewWrapper.innerHTML = generateSlideHTML(slide, state.currentSlideIndex, state.slides.length, false);
  updateImageSelection();
}

function updateImageSelection() {
  if (state.activeTab === 'showcase') return;
  dom.previewWrapper.querySelectorAll('.slide-image-wrapper').forEach(el => {
    el.classList.toggle('selected', el.dataset.imageId === selectedImageId);
  });
}


// ——— PREVIEW SCALING ———
function handlePreviewResize() {
  const c = dom.previewContainer;
  if (!c) return;
  const cw = c.clientWidth - 32;
  const ch = c.clientHeight - 16;
  const sx = cw / 1080;
  const sy = ch / 1350;
  const scale = Math.min(sx, sy, 0.55);
  currentPreviewScale = scale;
  dom.previewWrapper.style.transform = `scale(${scale})`;
  dom.previewWrapper.style.transformOrigin = 'top center';
  dom.previewWrapper.style.width = '1080px';
  dom.previewWrapper.style.height = '1350px';
  dom.previewWrapper.style.marginBottom = `-${1350 * (1 - scale)}px`;
}


// ——— GENERATE SLIDE HTML ———
function generateSlideHTML(slide, index, total, isExport = false) {
  if (state.activeTab === 'showcase') {
    return generateShowcaseSlideHTML(slide, index, total, isExport);
  }

  const pad = String(index + 1).padStart(2, '0');
  const padTotal = String(total).padStart(2, '0');
  const accent = state.settings.accentColor;
  const handle = state.settings.handle;

  const hs = slide.headingSize || 84;
  const bs = slide.bodySize || 20;
  const subtitleS = slide.subtitleSize ?? Math.round(bs * 1.05);
  const headerS = slide.headerSize ?? bs;
  const footerS = slide.footerSize ?? bs;
  const stepS = slide.stepSize ?? Math.round(hs * 0.4);
  const bodyS = slide.bodyTextSize ?? (slide.bodySize || 20);
  const calloutS = slide.calloutSize ?? Math.max(14, bodyS - 2);
  const itemS = slide.itemSize ?? bodyS;
  const ctaS = slide.ctaSize ?? Math.max(13, bodyS - 3);
  const px = slide.paddingX || 56;
  const py = slide.paddingY || 48;
  const align = slide.textAlign || 'left';
  const valign = slide.verticalAlign || 'top';

  // Fonts
  const fontH = slide.fontHeading || 'Playfair Display';
  const fontS = slide.fontSubtitle || 'Inter';
  const fontB = slide.fontBody || 'Inter';
  const fontL = slide.fontList || 'Inter';

  // Margins
  const spH = slide.spaceHeading ?? 24;
  const spS = slide.spaceSubtitle ?? 28;
  const spB = slide.spaceBody ?? 32;
  const spI = slide.spaceItems ?? 28;
  const spC = slide.spaceCallout ?? 20;
  const spCta = slide.spaceCta ?? 16;

  // Background Customization
  let bgStyle = '';
  if (slide.bgType === 'custom' && slide.bgCustomSrc) {
    bgStyle = `background-image: url(${slide.bgCustomSrc}); background-size: cover; background-position: center;`;
  } else if (slide.bgType === 'solid') {
    bgStyle = `background-color: ${slide.bgColor || '#fffef8'}; background-image: none;`;
  }

  const blurVal = slide.bgBlur || 0;
  const overlayVal = (slide.bgOverlay || 0) / 100;
  const noiseVal = (slide.bgNoise || 0) / 100;
  
  const overlayColor = slide.theme === 'dark' ? '#000000' : '#fffef8';
  let overlayHTML = '';
  if (overlayVal > 0 || blurVal > 0) {
    overlayHTML += `<div class="slide-bg-overlay" style="background:${overlayColor}; opacity:${overlayVal}; backdrop-filter: blur(${blurVal}px); -webkit-backdrop-filter: blur(${blurVal}px); position:absolute; inset:0; z-index:1; pointer-events:none"></div>`;
  }
  if (noiseVal > 0) {
    overlayHTML += `<div class="slide-noise-overlay" style="position:absolute; inset:0; z-index:1; pointer-events:none; opacity:${noiseVal}; filter:url('#cinematic-noise');"></div>`;
  }

  // Derived sizes
  const subtitleSize = subtitleS;
  
  
  const itemNumSize = itemS;
  const itemTextSize = itemS;

  // Process heading
  const processedHeading = slide.heading.replace(/\{([^}]+)\}/g, '<span class="accent-word" data-text="$1">$1</span>');

  // Images HTML
  let imagesHTML = '';
  if (slide.images && slide.images.length > 0) {
    imagesHTML = slide.images.map(img => {
      const h = Math.round(img.width / (img.aspectRatio || 1));
      const sel = img.id === selectedImageId && !isExport ? 'selected' : '';
      const layer = img.layer === 'back' ? 'layer-back' : 'layer-front';
      return `<div class="slide-image-wrapper ${sel} ${layer}" data-image-id="${img.id}"
        style="left:${img.x}px;top:${img.y}px;width:${img.width}px;height:${h}px;opacity:${img.opacity != null ? img.opacity : 1};">
        <img src="${img.src}" style="border-radius:${img.borderRadius || 0}px" draggable="false" alt="">
        ${!isExport ? '<div class="resize-handle rh-se"></div>' : ''}
      </div>`;
    }).join('');
  }

  // Items
  let itemsHTML = '';
  if (slide.items && slide.items.length > 0) {
    if (slide.itemStyle === 'badge') {
      itemsHTML = `<div class="slide-badge-items" style="margin-bottom:${spI}px">${slide.items.map(it => `
        <div class="badge-row"><span class="badge-label" style="font-family:'${fontL}'">${esc(it.label)}</span>
        <span class="badge-text" style="font-family:'${fontL}';font-size:${Math.max(14, itemS - 2)}px">${esc(it.text)}</span></div>`).join('')}</div>`;
    } else {
      itemsHTML = `<div class="slide-items" style="gap:${Math.round(bs * 0.75)}px;margin-bottom:${spI}px">${slide.items.map(it => `
        <div class="slide-item"><span class="item-num" style="font-family:'${fontL}';font-size:${itemNumSize}px">${esc(it.label)}</span>
        <span class="item-text" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontL}';font-size:${itemTextSize}px">${esc(it.text)}</span></div>`).join('')}</div>`;
    }
  }

  // Callout
  let calloutHTML = '';
  if (slide.callout) {
    calloutHTML = `<div class="slide-callout" style="margin-bottom:${spC}px">
      <span class="slide-callout-arrow" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontB}';font-size:${calloutS}px">\u2192</span>
      <span class="slide-callout-text" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontB}';font-size:${calloutS}px">${esc(slide.callout)}</span></div>`;
  }

  // CTA
  let ctaHTML = '';
  if (slide.ctaButton) {
    ctaHTML = `<div class="slide-cta-btn" style="font-family:'${fontB}';font-size:${ctaS}px;margin-bottom:${spCta}px">${esc(slide.ctaButton)} &nbsp;\u2192</div>`;
  }

  // Body text
  let bodyHTML = '';
  if (slide.bodyText) {
    bodyHTML = `<p class="slide-body-text" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontB}';font-size:${bodyS}px;margin-bottom:${spB}px">${esc(slide.bodyText)}</p>`;
  }

  // Section
  let sectionHTML = '';
  if (slide.sectionLabel || (slide.arrowItems && slide.arrowItems.length > 0)) {
    const divider = slide.showSectionDivider !== false ? '<div class="section-divider"></div>' : '';
    sectionHTML = `${divider}
      ${slide.sectionLabel ? `<div class="section-label" style="font-family:'${fontB}'">${esc(slide.sectionLabel)}</div>` : ''}
      ${slide.arrowItems && slide.arrowItems.length > 0 ? `<div class="slide-arrow-items" style="margin-bottom:${spI}px">${slide.arrowItems.map(it => `
        <div class="arrow-item" style="font-family:'${fontL}';font-size:${itemS}px">
        <span class="arrow-item-arrow">\u2192</span><span>${esc(it)}</span></div>`).join('')}</div>` : ''}`;
  }

  // Subtitle
  let subtitleHTML = '';
  if (slide.subtitle) {
    subtitleHTML = `<p class="slide-subtitle" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontS}';font-size:${subtitleSize}px;margin-bottom:${spS}px">${esc(slide.subtitle)}</p>`;
  }

  // Handle HTML
  const displayHandle = state.settings.handle || '@yourusername';
  const creatorName = state.settings.creatorName || '';
  const creatorTitle = state.settings.creatorTitle || '';
  const avatarImage = state.settings.avatarImage || '';

  const avatarHTML = avatarImage ? `<img src="${avatarImage}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; margin-right: 10px; border: 2px solid rgba(255,255,255,0.1);">` : '';
  const brandFooterHTML = (creatorName || avatarImage) ? `
    <div class="slide-handle" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}position:absolute; bottom:${py}px; left:${px}px; display:flex; align-items:center; z-index:4; text-align: left;">
      ${avatarHTML}
      <div style="display:flex; flex-direction:column; justify-content:center;">
        <div style="font-family:'${fontB}'; font-weight:700; font-size:${footerS}px; line-height:1.2;">${esc(creatorName || displayHandle)}</div>
        ${creatorTitle ? `<div style="font-family:'${fontB}'; font-weight:400; font-size:${Math.round(bs*0.8)}px; opacity: 0.6; line-height:1.2; margin-top:2px;">${esc(creatorTitle)}</div>` : ''}
      </div>
    </div>
  ` : `<div class="slide-handle" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}font-family:'${fontB}';font-size:${footerS}px;position:absolute; bottom:${py}px;left:${px}px">+ ${esc(displayHandle)}</div>`;
  
  const handleHTML = slide.showHandle !== false ? brandFooterHTML : '';

  // Swipe
  let swipeHTML = slide.swipeIndicator ? `<div class="slide-swipe" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}font-family:'${fontB}';font-size:${footerS}px">Swipe \u2192</div>` : '';

  // Header line
  const headerLine = slide.showHeaderLine !== false ? `<div class="slide-header-line"></div>` : '';

  // Watermark & handle
  const watermark = slide.showWatermark !== false ? `<div class="slide-watermark">${pad}</div>` : '';
  const saveForLaterHTML = slide.showSaveForLater !== false ? `<div class="slide-save-footer" style="font-family:'${fontB}';font-size:${footerS}px;position:absolute;bottom:${py}px;right:${px}px;">Save for later \u2192</div>` : '';

  // Vertical spacers
  const spacerTop = valign !== 'top' ? '<div class="slide-spacer-top" style="flex:1"></div>' : '';
  const spacerBottom = valign !== 'bottom' ? '<div class="slide-spacer"></div>' : '';
  const effectClass = slide.textEffect === 'gradient' ? 'text-effect-gradient' : '';

  return `<div class="carousel-slide theme-${slide.theme} ${effectClass}" style="--slide-accent:${accent}; ${bgStyle}">
    ${overlayHTML}
    <div class="slide-inner align-${align} valign-${valign}" style="padding:${py}px ${px}px; z-index: 3; position: relative;">
      <!-- Header -->
      <div class="slide-header">
        <span class="slide-tag" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;border-color:${slide.cornerColor} !important;` : ``}font-family:'${fontB}';font-size:${headerS}px">[ ${esc(slide.categoryTag)} ]</span>
        <span class="slide-counter" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}font-family:'${fontB}';font-size:${headerS}px">${pad} / ${padTotal}</span>
      </div>
      ${headerLine}
      ${spacerTop}
      ${slide.stepLabel ? `<div class="slide-step" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontB}';font-size:${stepS}px">${esc(slide.stepLabel)}</div>` : ''}
      <h1 class="slide-title" style="${slide.headingColor ? `color:${slide.headingColor} !important;` : ``}font-family:'${fontH}';font-size:${hs}px;line-height:${hs <= 70 ? 1.12 : 1.04};margin-bottom:${spH}px">${processedHeading}</h1>
      ${subtitleHTML}
      ${bodyHTML}
      ${itemsHTML}
      ${calloutHTML}
      ${sectionHTML}
      ${ctaHTML}
      ${swipeHTML}
      ${spacerBottom}
      <div class="slide-footer" style="padding:0 ${px}px ${py}px">
        ${watermark}
        ${handleHTML}
        ${saveForLaterHTML}
      </div>
    </div>
    ${imagesHTML}
  </div>`;
}

// ——— GENERATE SHOWCASE SLIDE HTML ———
function generateShowcaseSlideHTML(slide, index, total, isExport = false) {
  const pad = String(index + 1).padStart(2, '0');
  const padTotal = String(total).padStart(2, '0');
  const accent = state.settings.accentColor;
  const handle = state.settings.handle;

  const fontH = slide.fontHeading || 'Outfit';
  const fontB = slide.fontBody || 'Inter';

  const hs = slide.headingSize || 42;
  const bs = slide.bodySize || 18;
  const subtitleS = slide.subtitleSize ?? Math.round(bs * 1.05);
  const headerS = slide.headerSize ?? bs;
  const footerS = slide.footerSize ?? bs;
  const stepS = slide.stepSize ?? Math.round(hs * 0.6);
  const bodyS = slide.bodyTextSize ?? (slide.bodySize || 18);
  const calloutS = slide.calloutSize ?? Math.max(14, bodyS - 2);
  const itemS = slide.itemSize ?? bodyS;

  const px = slide.paddingX || 56;
  const py = slide.paddingY || 48;

  const spH = slide.spaceHeading ?? 28;
  const spL = slide.spaceLogo ?? 36;
  const spM = slide.spaceMockup ?? 35;

  const logoSize = slide.logoSize || 110;

  const align = slide.textAlign || 'center';
  const valign = slide.verticalAlign || 'center';
  
  let alignCss = 'center';
  let justifyCss = 'center';

  if (align === 'left') alignCss = 'flex-start';
  if (align === 'right') alignCss = 'flex-end';
  
  if (valign === 'top') justifyCss = 'flex-start';
  if (valign === 'bottom') justifyCss = 'flex-end';
  const frameStyle = slide.frameStyle || 'safari';
  const ratio = parseFloat(slide.aspectRatio || '1.6');

  // Header Title & Counter
  const categoryHTML = slide.categoryTag ? `<span class="slide-tag" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;border-color:${slide.cornerColor} !important;` : ``}font-family:'${fontB}';font-size:${headerS}px">[ ${esc(slide.categoryTag)} ]</span>` : '';
  const counterHTML = `<span class="slide-counter" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}font-family:'${fontB}';font-size:${headerS}px">${pad} / ${padTotal}</span>`;

  // Background style
  let bgClass = '';
  let bgStyle = '';

  if (slide.bgType === 'custom' && slide.bgCustomSrc) {
    bgStyle = `background-image: url(${slide.bgCustomSrc}); background-size: cover; background-position: center;`;
  } else if (slide.bgType === 'solid') {
    bgClass = 'bg-solid';
    bgStyle = `background-color: ${slide.bgColor || '#f1e5cb'}; background-image: none;`;
  } else {
    // Default diagonal pattern style is rendered via CSS
  }

  // Handle HTML was defined later in the function

  // Swipe HTML
  const swipeHTML = slide.swipeIndicator && slide.swipeText ? `<div class="slide-swipe" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}font-family:'${fontB}';font-size:${footerS}px;position:absolute; bottom:${py}px;right:${px}px">${esc(slide.swipeText)} \u2192</div>` : '';

  const blurVal = slide.bgBlur || 0;
  const overlayVal = (slide.bgOverlay || 0) / 100;
  const noiseVal = (slide.bgNoise || 0) / 100;
  
  const overlayColor = slide.theme === 'dark' ? '#000000' : '#fffef8';
  let overlayHTML = '';
  if (overlayVal > 0 || blurVal > 0) {
    overlayHTML += `<div class="slide-bg-overlay" style="background:${overlayColor}; opacity:${overlayVal}; backdrop-filter: blur(${blurVal}px); -webkit-backdrop-filter: blur(${blurVal}px); position:absolute; inset:0; z-index:2; pointer-events:none"></div>`;
  }
  if (noiseVal > 0) {
    overlayHTML += `<div class="slide-noise-overlay" style="position:absolute; inset:0; z-index:2; pointer-events:none; opacity:${noiseVal}; filter:url('#cinematic-noise');"></div>`;
  }

  let mainContentHTML = '';
  let mockupBlockHTML = '';

  if (slide.slideType === 'cover') {
    const rawHeading = slide.coverHeading || 'A catchy hook {here}';
    const processedHeading = rawHeading.replace(/\{([^}]+)\}/g, '<span class="accent-word-cover" data-text="$1" style="color: var(--slide-accent);">$1</span>');
    const imageContent = slide.coverImage 
      ? `<img src="${slide.coverImage}" class="showcase-cover-image" style="width: 100%; height: auto; border-radius: 12px; margin-top: ${spM}px; object-fit: cover; aspect-ratio: ${ratio};" alt="">` 
      : `<div class="mockup-placeholder showcase-cover-image-placeholder" style="font-family:'${fontB}'; margin-top: ${spM}px; aspect-ratio: ${ratio}; border-radius: 12px;">
          <span style="color:#71717a;font-size:14px;">Upload Cover Image</span>
        </div>`;

    mainContentHTML = `
      <div class="showcase-cover-wrapper" style="display:flex; flex-direction:column; justify-content:center; height:100%; flex: 1;">
        <h1 class="showcase-cover-title" style="${slide.headingColor ? `color:${slide.headingColor} !important;` : ``}font-family:'${fontH}';font-size:${hs}px; margin:0; line-height: 1.1; letter-spacing: -0.02em;">${processedHeading}</h1>
        ${imageContent}
      </div>
    `;
  } else if (slide.slideType === 'engagement') {
    // Smiley + Buttons + Follow Capsule
    const smileySVG = `
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round">
        <circle cx="50" cy="50" r="40"/>
        <circle cx="35" cy="40" r="4" fill="currentColor"/>
        <circle cx="65" cy="40" r="4" fill="currentColor"/>
        <path d="M35 60 C 40 70, 60 70, 65 60" />
      </svg>`;

    const btnsHTML = (slide.engagementButtons || []).map(b => {
      let icon = '';
      if (b.type === 'like') icon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-right:6px"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
      else if (b.type === 'comment') icon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-right:6px"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
      else icon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-right:6px"><line x1="22" y1="2" x2="11" y2="13"/><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
      
      return `<button class="engagement-btn" style="font-family:'${fontB}'">${icon}${esc(b.text)}</button>`;
    }).join('');

    const avatarHTML = slide.followAvatar 
      ? `<img class="follow-avatar" src="${slide.followAvatar}" alt="">` 
      : `<div class="follow-avatar" style="display:flex;align-items:center;justify-content:center;background:var(--slide-accent,#C0421B);color:#fff;font-family:'${fontB}';font-size:12px;font-weight:bold">${handle ? handle.charAt(1).toUpperCase() : 'U'}</div>`;

    mainContentHTML = `
      <div class="showcase-smiley-container" style="margin-top:${spL}px">
        <div class="showcase-smiley">${smileySVG}</div>
      </div>
      <h1 class="showcase-title" style="${slide.headingColor ? `color:${slide.headingColor} !important;` : ``}font-family:'${fontH}';font-size:${hs}px;margin-bottom:${spH}px">${esc(slide.title)}</h1>
      <div class="showcase-engagement-buttons">
        ${btnsHTML}
      </div>
      ${slide.followText ? `
      <div class="showcase-follow-capsule" style="font-family:'${fontB}'">
        ${avatarHTML}
        <span>${esc(slide.followText)}</span>
      </div>` : ''}
    `;
  } else if (slide.slideType === 'outro') {
    // Outro Page
    const outroKeyword = slide.title || 'keyword';
    const keywordHTML = `<span style="color:var(--slide-accent);font-weight:bold">${esc(outroKeyword)}</span>`;
    const ctaText = slide.callout || `Comment ${outroKeyword} to get all the links in DM`;
    const processedCta = ctaText.replace(new RegExp(outroKeyword, 'gi'), keywordHTML);
    
    mainContentHTML = `
      <div class="showcase-outro-container" style="display:flex; flex-direction:column; justify-content:center; align-items:center; height:100%; text-align:center;">
        <h1 class="showcase-title" style="${slide.headingColor ? `color:${slide.headingColor} !important;` : ``}font-family:'${fontH}';font-size:${hs}px;margin-bottom:${spH}px">${processedCta}</h1>
      </div>
    `;
  } else {
    // slideType === 'resource'
    // Step Label + Logo + Title + Mockup + Link Pill
    
    const stepLabelHTML = slide.stepLabel 
      ? `<div class="showcase-step-label" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontH}';font-size:${stepS}px;margin-bottom:10px;font-weight:500;">${esc(slide.stepLabel)}</div>`
      : '';

    const logoContent = slide.logoSrc 
      ? `<img src="${slide.logoSrc}" alt="">` 
      : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:var(--slide-accent,#C0421B);color:#fff;font-family:'${fontH}';font-size:${Math.round(logoSize*0.4)}px;font-weight:bold">${slide.title ? slide.title.charAt(0) : 'F'}</div>`;

    const logoHTML = (slide.logoSize > 0 && slide.showLogo !== false) 
      ? `<div class="showcase-logo" style="width:${logoSize}px;height:${logoSize}px;margin-bottom:16px;">${logoContent}</div>`
      : '';

    const mediaOffsetY = slide.mediaOffsetY !== undefined ? slide.mediaOffsetY : 50;
    const objectPos = `object-position: 50% ${mediaOffsetY}%;`;

    let mediaContent = '';
    if (slide.mediaType === 'video' && slide.mediaSrc) {
      mediaContent = `<video src="${slide.mediaSrc}" autoplay loop muted playsinline style="${objectPos}"></video>`;
    } else if (slide.mediaType === 'image' && slide.mediaSrc) {
      mediaContent = `<img src="${slide.mediaSrc}" alt="" style="${objectPos}">`;
    } else {
      mediaContent = `
        <div class="mockup-placeholder" style="font-family:'${fontB}'">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#71717a" stroke-width="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
          <span style="color:#71717a;font-size:12px;margin-top:6px">Upload ${slide.mediaType === 'video' ? 'Video' : 'Image'}</span>
        </div>`;
    }

    // Mockup styling
    let mockupHTML = '';
    const mw = slide.mockupWidth || (frameStyle==='iphone'?320:800);
    
    if (frameStyle === 'iphone') {
      mockupHTML = `
        <div class="mockup-iphone" style="width:${mw}px; aspect-ratio: 9/19;">
          <div class="iphone-speaker"></div>
          <div class="iphone-screen">
            ${mediaContent}
          </div>
        </div>`;
    } else if (frameStyle === 'glass') {
      mockupHTML = `
        <div class="mockup-glass" style="width:${mw}px; aspect-ratio:${ratio}">
          ${mediaContent}
        </div>`;
    } else if (frameStyle === 'none') {
      mockupHTML = `
        <div class="mockup-none" style="width:${mw}px; aspect-ratio:${ratio}">
          ${mediaContent}
        </div>`;
    } else {
      // safari (default)
      mockupHTML = `
        <div class="showcase-mockup safari-mockup" style="width:${mw}px;">
          <div class="mockup-header">
            <div class="mockup-dot red"></div>
            <div class="mockup-dot yellow"></div>
            <div class="mockup-dot green"></div>
            <div class="mockup-search-bar" style="font-family:'${fontB}'">${esc(slide.linkText || 'search...')}</div>
          </div>
          <div class="mockup-media-container" style="aspect-ratio:${ratio}">
            ${mediaContent}
          </div>
        </div>`;
    }

    const pillBg = slide.linkBgColor || '#fffef8';
    const pillCol = slide.linkTextColor || '#000000';
    const linkPillHTML = (slide.linkText && frameStyle !== 'iphone') ? `
      <div class="showcase-link-pill" style="background:${pillBg};color:${pillCol};font-family:'${fontB}';margin-top:20px;">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-right:4px"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        <span>${esc(slide.linkText)}</span>
      </div>` : '';

    // Title Block
    mainContentHTML = `
      <div class="showcase-logo-container" style="margin-top:${spL}px; display:flex; flex-direction:column; align-items:center;">
        ${stepLabelHTML}
        ${logoHTML}
        <h1 class="showcase-title" style="${slide.headingColor ? `color:${slide.headingColor} !important;` : ``}font-family:'${fontH}';font-size:${hs}px;margin-bottom:${spH}px">${esc(slide.title)}</h1>
      </div>
    `;
    
    // The mockup block will be assembled after subtitles
    mockupBlockHTML = `
      <div class="showcase-mockup-wrapper" style="margin-bottom:${spM}px; width:100%; display:flex; flex-direction:column; align-items:center;">
        ${mockupHTML}
        ${linkPillHTML}
      </div>
    `;
  }

  // Images HTML
  let imagesHTML = '';
  if (slide.images && slide.images.length > 0) {
    imagesHTML = slide.images.map(img => {
      const h = Math.round(img.width / (img.aspectRatio || 1));
      const sel = img.id === selectedImageId && !isExport ? 'selected' : '';
      const layer = img.layer === 'back' ? 'layer-back' : 'layer-front';
      return `<div class="slide-image-wrapper ${sel} ${layer}" data-image-id="${img.id}"
        style="left:${img.x}px;top:${img.y}px;width:${img.width}px;height:${h}px;opacity:${img.opacity != null ? img.opacity : 1};">
        <img src="${img.src}" style="border-radius:${img.borderRadius || 0}px" draggable="false" alt="">
        ${!isExport ? '<div class="resize-handle rh-se"></div>' : ''}
      </div>`;
    }).join('');
  }

  // Items
  let itemsHTML = '';
  if (slide.items && slide.items.length > 0) {
    const spI = slide.spaceItems ?? 28;
    const fontL = slide.fontList || 'Inter';
    const itemNumSize = itemS;
    const itemTextSize = itemS;
    
    if (slide.itemStyle === 'badge') {
      itemsHTML = `<div class="slide-badge-items" style="margin-bottom:${spI}px">${slide.items.map(it => `
        <div class="badge-row"><span class="badge-label" style="font-family:'${fontL}'">${esc(it.label)}</span>
        <span class="badge-text" style="font-family:'${fontL}';font-size:${Math.max(14, itemS - 2)}px">${esc(it.text)}</span></div>`).join('')}</div>`;
    } else {
      itemsHTML = `<div class="slide-items" style="gap:${Math.round(bs * 0.75)}px;margin-bottom:${spI}px">${slide.items.map(it => `
        <div class="slide-item"><span class="item-num" style="font-family:'${fontL}';font-size:${itemNumSize}px">${esc(it.label)}</span>
        <span class="item-text" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontL}';font-size:${itemTextSize}px">${esc(it.text)}</span></div>`).join('')}</div>`;
    }
  }

  // Callout
  let calloutHTML = '';
  if (slide.callout) {
    const spC = slide.spaceCallout ?? 20;
    
    calloutHTML = `<div class="slide-callout" style="margin-bottom:${spC}px">
      <span class="slide-callout-arrow" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontB}';font-size:${calloutS}px">\u2192</span>
      <span class="slide-callout-text" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontB}';font-size:${calloutS}px">${esc(slide.callout)}</span></div>`;
  }

  // Body text
  let bodyHTML = '';
  if (slide.bodyText) {
    const spB = slide.spaceBody ?? 32;
    bodyHTML = `<p class="slide-body-text" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontB}';font-size:${bodyS}px;margin-bottom:${spB}px">${esc(slide.bodyText)}</p>`;
  }

  // Subtitle
  let subtitleHTML = '';
  if (slide.subtitle) {
    const fontS = slide.fontSubtitle || 'Inter';
    const subtitleSize = subtitleS;
    const spS = slide.spaceSubtitle ?? 28;
    subtitleHTML = `<p class="slide-subtitle" style="${slide.textColor ? `color:${slide.textColor} !important;` : ``}font-family:'${fontS}';font-size:${subtitleSize}px;margin-bottom:${spS}px">${esc(slide.subtitle)}</p>`;
  }

  // Save for later bookmark
  const saveForLaterHTML = slide.slideType === 'outro' ? `
    <div class="save-for-later-pill" style="position:absolute;bottom:${py}px;right:${px}px;display:flex;align-items:center;background:#fff;color:#000;padding:8px 16px;border-radius:24px;font-family:'${fontB}';font-weight:600;font-size:14px;box-shadow:0 4px 12px rgba(0,0,0,0.1); z-index:4;">
      Save for later <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none" style="margin-left:6px"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
    </div>` : '';
  
  // Brand Footer
  const displayHandle = state.settings.handle || '@yourusername';
  const creatorName = state.settings.creatorName || '';
  const creatorTitle = state.settings.creatorTitle || '';
  const avatarImage = state.settings.avatarImage || '';

  const avatarHTML = avatarImage ? `<img src="${avatarImage}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; margin-right: 10px; border: 2px solid rgba(255,255,255,0.1);">` : '';
  const brandFooterHTML = (creatorName || avatarImage) ? `
    <div class="slide-handle" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}position:absolute; bottom:${py}px; left:${px}px; display:flex; align-items:center; z-index:4; text-align: left;">
      ${avatarHTML}
      <div style="display:flex; flex-direction:column; justify-content:center;">
        <div style="font-family:'${fontB}'; font-weight:700; font-size:${footerS}px; line-height:1.2;">${esc(creatorName || displayHandle)}</div>
        ${creatorTitle ? `<div style="font-family:'${fontB}'; font-weight:400; font-size:${Math.round(bs*0.8)}px; opacity: 0.6; line-height:1.2; margin-top:2px;">${esc(creatorTitle)}</div>` : ''}
      </div>
    </div>
  ` : `<div class="slide-handle" style="${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}font-family:'${fontB}';font-size:${footerS}px;position:absolute; bottom:${py}px;left:${px}px">+ ${esc(displayHandle)}</div>`;
  
  const handleHTML = slide.showHandle !== false ? brandFooterHTML : '';

  const effectClass = slide.textEffect === 'gradient' ? 'text-effect-gradient' : '';

  const contactText = state.settings.contactText || '';
  const topContactHTML = contactText ? `<div style="font-family:'${fontB}';font-weight:500;font-size:${headerS}px; ${slide.cornerColor ? `color:${slide.cornerColor} !important;` : ``}opacity:0.9;">${esc(contactText)}</div>` : categoryHTML;

  return `<div class="carousel-slide showcase-style theme-${slide.theme} ${bgClass} ${effectClass}" style="--slide-accent:${accent};${bgStyle}">
    ${overlayHTML}
    <div class="slide-inner" style="padding:${py}px ${px}px; z-index: 3; position: relative; display: flex; flex-direction: column;">
      <!-- Header -->
      <div class="slide-header" style="width:100%; display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px;">
        ${topContactHTML}
        ${counterHTML}
      </div>
      <div class="showcase-content-blocks" style="flex:1; display:flex; flex-direction:column; justify-content:${justifyCss}; align-items:${alignCss}; text-align:${align};">
        ${mainContentHTML}
        ${subtitleHTML}
        ${mockupBlockHTML || ''}
        ${bodyHTML}
        ${itemsHTML}
        ${calloutHTML}
      </div>
        ${handleHTML}
        ${slide.slideType === 'outro' ? saveForLaterHTML : swipeHTML}
    </div>
    ${imagesHTML}
  </div>`;
}


// ——— RENDER EDITOR ———
function renderEditor() {
  if (!state.slides.length) { dom.editorBody.innerHTML = '<p style="color:#52525b;padding:20px;">No slide selected.</p>'; return; }
  const s = state.slides[state.currentSlideIndex];
  const i = state.currentSlideIndex;

  if (state.activeTab === 'showcase') {
    renderShowcaseEditor(s, i);
    return;
  }

  dom.editorBody.innerHTML = `
    <div style="margin-bottom: 16px;">
      <button class="btn btn-secondary btn-full" onclick="applyStylesToAll()" title="Apply current fonts, spacing, layout, and theme to all slides">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:6px"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        Apply Styles to All Slides
      </button>
    </div>
    ${editorSection('Layout & Theme', 'layout', `
      <div class="form-group">
        <label>Theme</label>
        <div class="theme-selector">
          <button class="theme-btn ${s.theme==='light'?'active':''}" onclick="setTheme('light')">Light</button>
          <button class="theme-btn ${s.theme==='dark'?'active':''}" onclick="setTheme('dark')">Dark</button>
          <button class="theme-btn ${s.theme==='accent'?'active':''}" onclick="setTheme('accent')">Accent</button>
        </div>
      </div>
      <div class="form-group">
        <label>Background Type</label>
        <select class="input" onchange="setField(${i}, 'bgType', this.value)">
          <option value="default" ${s.bgType==='default'?'selected':''}>Theme Default</option>
          <option value="solid" ${s.bgType==='solid'?'selected':''}>Solid Color</option>
          <option value="custom" ${s.bgType==='custom'?'selected':''}>Custom Image</option>
        </select>
      </div>
      ${s.bgType==='solid' ? `
      <div class="form-group">
        <label>Solid BG Color</label>
        <input type="color" class="input" value="${s.bgColor || '#fffef8'}" oninput="setColor(${i}, 'bgColor', this.value)">
      </div>` : ''}
      ${s.bgType==='custom' ? `
      <div class="form-group">
        <label>Custom BG Image</label>
        <input type="file" accept="image/*" onchange="handleSlideBgUpload(event, ${i})">
      </div>` : ''}
      ${s.bgType==='custom' || s.bgType==='solid' ? `
      <div class="form-group">
        <label>BG Blur</label>
        <div class="range-group">
          <input type="range" min="0" max="20" value="${s.bgBlur||0}" oninput="setRange(${i}, 'bgBlur', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.bgBlur||0}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>BG Overlay Opacity</label>
        <div class="range-group">
          <input type="range" min="0" max="90" value="${s.bgOverlay||0}" oninput="setRange(${i}, 'bgOverlay', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.bgOverlay||0}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">%</span>
          </div>
        </div>
      </div>` : ''}
      <div class="form-group">
        <label>Noise/Grain (Cinematic)</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.bgNoise||0}" oninput="setRange(${i}, 'bgNoise', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.bgNoise||0}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">%</span>
          </div>
        </div>
      </div>
      <div class="form-group" style="margin-top:10px; border-top:1px solid var(--app-border); padding-top:10px">
        <label>Text Alignment</label>
        <div class="align-selector">
          <button class="align-btn ${s.textAlign==='left'?'active':''}" onclick="setField(${i},'textAlign','left')">Left</button>
          <button class="align-btn ${s.textAlign==='center'?'active':''}" onclick="setField(${i},'textAlign','center')">Center</button>
          <button class="align-btn ${s.textAlign==='right'?'active':''}" onclick="setField(${i},'textAlign','right')">Right</button>
        </div>
      </div>
      <div class="form-group">
        <label>Vertical Position</label>
        <div class="align-selector">
          <button class="align-btn ${s.verticalAlign==='top'?'active':''}" onclick="setField(${i},'verticalAlign','top')">Top</button>
          <button class="align-btn ${s.verticalAlign==='center'?'active':''}" onclick="setField(${i},'verticalAlign','center')">Center</button>
          <button class="align-btn ${s.verticalAlign==='bottom'?'active':''}" onclick="setField(${i},'verticalAlign','bottom')">Bottom</button>
        </div>
      </div>
      <div class="form-group" style="margin-top:10px; border-top:1px solid var(--app-border); padding-top:10px">
        <label>Highlighted Word Style</label>
        <select class="input" onchange="setField(${i}, 'textEffect', this.value)">
          <option value="solid" ${s.textEffect!=='gradient'?'selected':''}>Solid Color</option>
          <option value="gradient" ${s.textEffect==='gradient'?'selected':''}>Glowing Gradient</option>
        </select>
      </div>
    `)}

    ${editorSection('Typography > Fonts', 'fonts', `
      <div class="form-group">
        <label>Heading Font</label>
        ${generateFontSelect(s.fontHeading || 'Outfit', `setField(${i},'fontHeading',this.value); this.style.fontFamily=this.value`)}
      </div>
      <div class="form-group">
        <label>Body/Footer Font</label>
        ${generateFontSelect(s.fontBody || 'Inter', `setField(${i},'fontBody',this.value); this.style.fontFamily=this.value`)}
      </div>
      <div class="form-group">
        
        <div class="form-group">
          <label>Heading Text Color (Override)</label>
          <div style="display:flex; gap:8px;">
            <input type="color" class="input" style="padding:0; width:40px; height:40px;" value="${s.headingColor || '#000000'}" oninput="setColorLive(${i}, 'headingColor', this.value, this)">
            <input type="text" class="input" style="flex:1;" placeholder="Default Theme" value="${s.headingColor || ''}" oninput="setColorLive(${i}, 'headingColor', this.value, this)">
            <button class="btn btn-secondary" onclick="setField(${i}, 'headingColor', '')">Clear</button>
          </div>
        </div>
        <div class="form-group">
          <label>Subtitle & Body Color (Override)</label>
          <div style="display:flex; gap:8px;">
            <input type="color" class="input" style="padding:0; width:40px; height:40px;" value="${s.textColor || '#000000'}" oninput="setColorLive(${i}, 'textColor', this.value, this)">
            <input type="text" class="input" style="flex:1;" placeholder="Default Theme" value="${s.textColor || ''}" oninput="setColorLive(${i}, 'textColor', this.value, this)">
            <button class="btn btn-secondary" onclick="setField(${i}, 'textColor', '')">Clear</button>
          </div>
        </div>
        <div class="form-group">
          <label>Corner Text Color (Override)</label>
          <div style="display:flex; gap:8px;">
            <input type="color" class="input" style="padding:0; width:40px; height:40px;" value="${s.cornerColor || '#000000'}" oninput="setColorLive(${i}, 'cornerColor', this.value, this)">
            <input type="text" class="input" style="flex:1;" placeholder="Default Theme" value="${s.cornerColor || ''}" oninput="setColorLive(${i}, 'cornerColor', this.value, this)">
            <button class="btn btn-secondary" onclick="setField(${i}, 'cornerColor', '')">Clear</button>
          </div>
        </div>\n

        <label>Headline Size</label>
        <div class="range-group">
          <input type="range" min="28" max="112" value="${s.headingSize || 42}" oninput="setRange(${i}, 'headingSize', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.headingSize || 42}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Subtitle Size</label>
        <div class="range-group">
          <input type="range" min="12" max="64" value="${s.subtitleSize ?? Math.round((s.bodySize||18)*1.05)}" oninput="setRange(${i},'subtitleSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.subtitleSize ?? Math.round((s.bodySize||18)*1.05)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Step Number Size</label>
        <div class="range-group">
          <input type="range" min="10" max="64" value="${s.stepSize ?? Math.round((s.headingSize||42)*0.6)}" oninput="setRange(${i},'stepSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.stepSize ?? Math.round((s.headingSize||42)*0.6)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      
      <div class="form-group">
        <label>Top Corner Size (Header)</label>
        <div class="range-group">
          <input type="range" min="10" max="32" value="${s.headerSize ?? (s.bodySize||18)}" oninput="setRange(${i},'headerSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.headerSize ?? (s.bodySize||18)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Bottom Corner Size (Footer)</label>
        <div class="range-group">
          <input type="range" min="10" max="32" value="${s.footerSize ?? (s.bodySize||18)}" oninput="setRange(${i},'footerSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.footerSize ?? (s.bodySize||18)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Body Text Size</label>
        <div class="range-group">
          <input type="range" min="12" max="32" value="${s.bodyTextSize ?? (s.bodySize||18)}" oninput="setRange(${i},'bodyTextSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.bodyTextSize ?? (s.bodySize||18)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Callout Size</label>
        <div class="range-group">
          <input type="range" min="10" max="48" value="${s.calloutSize ?? Math.max(14, (s.bodySize||20)-2)}" oninput="setRange(${i},'calloutSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.calloutSize ?? Math.max(14, (s.bodySize||20)-2)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>List Item Size</label>
        <div class="range-group">
          <input type="range" min="10" max="48" value="${s.itemSize ?? (s.bodySize||20)}" oninput="setRange(${i},'itemSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.itemSize ?? (s.bodySize||20)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>CTA Button Size</label>
        <div class="range-group">
          <input type="range" min="10" max="48" value="${s.ctaSize ?? Math.max(13, (s.bodySize||20)-3)}" oninput="setRange(${i},'ctaSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.ctaSize ?? Math.max(13, (s.bodySize||20)-3)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
    `)}

    ${editorSection('Spacing & Padding', 'spacing', `
      <div class="form-group">
        <label>Space below Heading</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceHeading??24}" oninput="setRange(${i},'spaceHeading',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceHeading??24}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below Subtitle</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceSubtitle??28}" oninput="setRange(${i},'spaceSubtitle',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceSubtitle??28}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below Body Text</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceBody??32}" oninput="setRange(${i},'spaceBody',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceBody??32}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below List Items</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceItems??28}" oninput="setRange(${i},'spaceItems',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceItems??28}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below Callout</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceCallout??20}" oninput="setRange(${i},'spaceCallout',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceCallout??20}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below CTA Button</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceCta??16}" oninput="setRange(${i},'spaceCta',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceCta??16}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group" style="margin-top:20px;border-top:1px solid var(--app-border);padding-top:10px">
        <label>Padding Horizontal</label>
        <div class="range-group">
          <input type="range" min="20" max="100" value="${s.paddingX||56}" oninput="setRange(${i},'paddingX',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.paddingX||56}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Padding Vertical</label>
        <div class="range-group">
          <input type="range" min="20" max="100" value="${s.paddingY||48}" oninput="setRange(${i},'paddingY',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.paddingY||48}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
    `)}

    ${editorSection('Content', 'content', `
      <div class="form-group">
        <label>Category Tag</label>
        <input type="text" class="input" value="${escAttr(s.categoryTag)}" oninput="updateField(${i},'categoryTag',this.value)" spellcheck="false">
      </div>
      <div class="form-group">
        <label>Step Label</label>
        <input type="text" class="input" value="${escAttr(s.stepLabel)}" placeholder="e.g. STEP 01" oninput="updateField(${i},'stepLabel',this.value)" spellcheck="false">
      </div>
      <div class="form-group">
        <label>Heading <span style="color:#52525b;font-weight:400;text-transform:none">{accent words}</span></label>
        <textarea class="input" rows="3" oninput="updateField(${i},'heading',this.value)">${esc(s.heading)}</textarea>
      </div>
      <div class="form-group">
        <label>Subtitle</label>
        <textarea class="input" rows="2" oninput="updateField(${i},'subtitle',this.value)">${esc(s.subtitle)}</textarea>
      </div>
      <div class="form-group">
        <label>Body Text <span style="color:#52525b;font-weight:400;text-transform:none">(CTA slides)</span></label>
        <textarea class="input" rows="2" oninput="updateField(${i},'bodyText',this.value)">${esc(s.bodyText)}</textarea>
      </div>
      <div class="form-group">
        <label class="inline-label">
          <input type="checkbox" ${s.swipeIndicator?'checked':''} onchange="updateField(${i},'swipeIndicator',this.checked)">
          Show "Swipe \u2192"
        </label>
      </div>
    `)}

    ${editorSection('Lines & Elements', 'lines', `
      <div class="toggle-row">
        <span class="toggle-label">Header line</span>
        <div class="toggle-switch ${s.showHeaderLine !== false ? 'active' : ''}" onclick="toggleField(${i},'showHeaderLine')"></div>
      </div>
      <div class="toggle-row">
        <span class="toggle-label">Section divider</span>
        <div class="toggle-switch ${s.showSectionDivider !== false ? 'active' : ''}" onclick="toggleField(${i},'showSectionDivider')"></div>
      </div>
      <div class="toggle-row">
        <span class="toggle-label">Watermark number</span>
        <div class="toggle-switch ${s.showWatermark !== false ? 'active' : ''}" onclick="toggleField(${i},'showWatermark')"></div>
      </div>
      <div class="toggle-row">
        <span class="toggle-label">Handle</span>
        <div class="toggle-switch ${s.showHandle !== false ? 'active' : ''}" onclick="toggleField(${i},'showHandle')"></div>
      </div>
    `)}

    ${editorSection('List Items', 'items', `
      <div class="item-style-selector">
        <button class="item-style-btn ${s.itemStyle==='numbered'?'active':''}" onclick="setItemStyle(${i},'numbered')">Numbered</button>
        <button class="item-style-btn ${s.itemStyle==='badge'?'active':''}" onclick="setItemStyle(${i},'badge')">Badge / Timeline</button>
      </div>
      <div class="items-list">${(s.items||[]).map((it, j) => `
        <div class="item-row">
          <input type="text" class="input item-label-input" value="${escAttr(it.label)}" oninput="updateItem(${i},${j},'label',this.value)" spellcheck="false">
          <input type="text" class="input item-text-input" value="${escAttr(it.text)}" oninput="updateItem(${i},${j},'text',this.value)">
          <button class="item-remove-btn" onclick="removeItem(${i},${j})" title="Remove">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>`).join('')}
      </div>
      <button class="add-item-btn" onclick="addItem(${i})">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Item
      </button>
    `)}

    ${editorSection('Callout & CTA', 'cta', `
      <div class="form-group">
        <label>Callout Text</label>
        <textarea class="input" rows="2" oninput="updateField(${i},'callout',this.value)">${esc(s.callout)}</textarea>
      </div>
      <div class="form-group">
        <label>CTA Button Text</label>
        <input type="text" class="input" value="${escAttr(s.ctaButton)}" oninput="updateField(${i},'ctaButton',this.value)">
      </div>
      <div class="form-group">
        <label>Section Label</label>
        <input type="text" class="input" value="${escAttr(s.sectionLabel)}" oninput="updateField(${i},'sectionLabel',this.value)" spellcheck="false">
      </div>
      <div class="form-group">
        <label>Arrow List <span style="color:#52525b;font-weight:400;text-transform:none">(one per line)</span></label>
        <textarea class="input" rows="4" oninput="updateArrowItems(${i},this.value)">${(s.arrowItems||[]).join('\n')}</textarea>
      </div>
    `)}

    ${editorSection('Images', 'images', `
      <div class="image-upload-area">
        <input type="file" id="imageUploadInput" accept="image/*" style="display:none" onchange="handleImageUpload(event,${i})">
        <button class="image-upload-btn" onclick="document.getElementById('imageUploadInput').click()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          Upload Image
        </button>
      </div>
      <div class="image-list">${(s.images||[]).map((img, j) => {
        const h = Math.round(img.width / (img.aspectRatio || 1));
        const sel = img.id === selectedImageId ? 'selected' : '';
        return `<div class="image-card ${sel}">
          <div class="image-card-header" onclick="selectImage('${img.id}')">
            <img src="${img.src}" class="image-card-thumb" alt="">
            <div class="image-card-info">
              <div class="image-card-name">Image ${j + 1}</div>
              <div class="image-card-size">${img.width}\u00d7${h}px</div>
            </div>
            <div class="image-card-actions">
              <button class="btn btn-sm btn-ghost btn-danger" onclick="event.stopPropagation();deleteImage(${i},'${img.id}')" title="Delete">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          <div class="image-card-body">
            <div class="form-group">
              <label>Width</label>
              <div class="range-group">
                <input type="range" min="30" max="1080" value="${img.width}" oninput="setImageProp('${img.id}','width',parseInt(this.value))">
                <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${img.width}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
              </div>
            </div>
            <div class="form-group">
              <label>Opacity</label>
              <div class="range-group">
                <input type="range" min="5" max="100" value="${Math.round((img.opacity != null ? img.opacity : 1)*100)}" oninput="setImageProp('${img.id}','opacity',parseInt(this.value)/100)">
                <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${Math.round((img.opacity != null ? img.opacity : 1)*100)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">%</span>
          </div>
              </div>
            </div>
            <div class="form-group">
              <label>Border Radius</label>
              <div class="range-group">
                <input type="range" min="0" max="100" value="${img.borderRadius||0}" oninput="setImageProp('${img.id}','borderRadius',parseInt(this.value))">
                <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${img.borderRadius||0}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
              </div>
            </div>
            <div class="form-group">
              <label>Layer</label>
              <div class="layer-selector">
                <button class="layer-btn ${(img.layer||'front')==='back'?'active':''}" onclick="setImageProp('${img.id}','layer','back')">Behind Text</button>
                <button class="layer-btn ${(img.layer||'front')==='front'?'active':''}" onclick="setImageProp('${img.id}','layer','front')">In Front</button>
              </div>
            </div>
          </div>
        </div>`;
      }).join('')}</div>
    `)}
  `;

  restoreCollapsedSections();
}

// ——— RENDER SHOWCASE EDITOR ———
function renderShowcaseEditor(s, i) {
  dom.editorBody.innerHTML = `
    <div style="margin-bottom: 16px;">
      <button class="btn btn-secondary btn-full" onclick="applyStylesToAll()" title="Apply current fonts, spacing, layout, and theme to all slides">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:6px"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        Apply Styles to All Slides
      </button>
    </div>

    ${editorSection('Layout & Background', 'showcase-layout', `
      <div class="form-group">
        <label>Theme</label>
        <div class="theme-selector">
          <button class="theme-btn ${s.theme==='light'?'active':''}" onclick="setTheme('light')">Light</button>
          <button class="theme-btn ${s.theme==='dark'?'active':''}" onclick="setTheme('dark')">Dark</button>
          <button class="theme-btn ${s.theme==='accent'?'active':''}" onclick="setTheme('accent')">Accent</button>
        </div>
      </div>
      <div class="form-group">
        <label>Background Type</label>
        <select class="input" onchange="setField(${i}, 'bgType', this.value)">
          <option value="default" ${s.bgType==='default'?'selected':''}>Theme Default</option>
          <option value="solid" ${s.bgType==='solid'?'selected':''}>Solid Color</option>
          <option value="custom" ${s.bgType==='custom'?'selected':''}>Custom Image</option>
        </select>
      </div>
      ${s.bgType==='solid' ? `
      <div class="form-group">
        <label>Background Color</label>
        <div style="display:flex; gap:10px;">
          <input type="color" style="width:40px; height:36px; padding:0; border:none; border-radius:4px; background:transparent; cursor:pointer;" value="${s.bgColor || '#f1e5cb'}" oninput="setColor(${i}, 'bgColor', this.value)">
          <input type="text" class="input" style="flex:1" value="${s.bgColor || '#f1e5cb'}" placeholder="#HEXCODE" oninput="let v = this.value; if(!v.startsWith('#')) v = '#' + v; if(v.length === 7) setColor(${i}, 'bgColor', v);" maxlength="7">
        </div>
      </div>` : ''}
      ${s.bgType==='custom' ? `
      <div class="form-group">
        <label>Custom Slide BG</label>
        <input type="file" accept="image/*" onchange="handleSlideBgUpload(event, ${i})">
      </div>` : ''}
      ${(s.bgType==='custom' || s.bgType==='solid' || s.bgType==='default') ? `
      <div class="form-group">
        <label>BG Blur</label>
        <div class="range-group">
          <input type="range" min="0" max="20" value="${s.bgBlur||0}" oninput="setRange(${i}, 'bgBlur', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.bgBlur||0}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>BG Overlay Opacity</label>
        <div class="range-group">
          <input type="range" min="0" max="90" value="${s.bgOverlay||0}" oninput="setRange(${i}, 'bgOverlay', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.bgOverlay||0}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">%</span>
          </div>
        </div>
      </div>` : ''}
      <div class="form-group">
        <label>Noise/Grain (Cinematic)</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.bgNoise||0}" oninput="setRange(${i}, 'bgNoise', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.bgNoise||0}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">%</span>
          </div>
        </div>
      </div>
    `)}

    ${editorSection('Slide Type', 'showcase-type', `
      <div class="form-group">
        <label>Content Layout</label>
        <select class="input" onchange="setField(${i}, 'slideType', this.value)">
          <option value="cover" ${s.slideType==='cover'?'selected':''}>Cover Page (Hook)</option>
          <option value="resource" ${s.slideType==='resource'?'selected':''}>Resource Mockup</option>
          <option value="engagement" ${s.slideType==='engagement'?'selected':''}>Smiley/Engagement</option>
          <option value="outro" ${s.slideType==='outro'?'selected':''}>Outro Page (Save/CTA)</option>
        </select>
      </div>
    `)}

    ${s.slideType === 'cover' ? `
    ${editorSection('Cover Details', 'showcase-cover-details', `
      <div class="form-group">
        <label>Hook Heading (use {word} to highlight)</label>
        <textarea class="input" rows="3" oninput="updateField(${i}, 'coverHeading', this.value)">${escAttr(s.coverHeading || 'A catchy hook {here}')}</textarea>
      </div>
      <div class="form-group">
        <label>Cover Image</label>
        <input type="file" accept="image/*" onchange="handleCoverImageUpload(event, ${i})">
      </div>
    `)}
    ` : s.slideType === 'engagement' ? `
    ${editorSection('Smiley Slide Details', 'showcase-smiley-details', `
      <div class="form-group">
        <label>Headline Title</label>
        <input type="text" class="input" value="${escAttr(s.title)}" oninput="updateField(${i}, 'title', this.value)">
      </div>
      <div class="form-group">
        <label>Button 1 (Like)</label>
        <input type="text" class="input" value="${escAttr(s.engagementButtons[0]?.text || 'Like')}" oninput="updateEngagementBtn(${i}, 0, this.value)">
      </div>
      <div class="form-group">
        <label>Button 2 (Comment)</label>
        <input type="text" class="input" value="${escAttr(s.engagementButtons[1]?.text || 'Comment')}" oninput="updateEngagementBtn(${i}, 1, this.value)">
      </div>
      <div class="form-group">
        <label>Button 3 (Share)</label>
        <input type="text" class="input" value="${escAttr(s.engagementButtons[2]?.text || 'Share')}" oninput="updateEngagementBtn(${i}, 2, this.value)">
      </div>
      <div class="form-group" style="margin-top:15px; border-top:1px solid var(--app-border); padding-top:10px">
        <label>Follow Avatar</label>
        <input type="file" accept="image/*" onchange="handleFollowAvatarUpload(event, ${i})">
      </div>
      <div class="form-group">
        <label>Follow Text</label>
        <input type="text" class="input" value="${escAttr(s.followText)}" oninput="updateField(${i}, 'followText', this.value)">
      </div>
    `)}
    ` : `
    ${editorSection('Logo & Title', 'showcase-logo-details', `
      <div class="form-group" style="display:flex; justify-content:space-between; align-items:center;">
        <label style="margin:0;">Logo File</label>
        <div style="display:flex; align-items:center; gap:8px;">
          <input type="checkbox" id="showLogo-${i}" ${s.showLogo !== false ? 'checked' : ''} onchange="updateField(${i}, 'showLogo', this.checked)">
          <label for="showLogo-${i}" style="margin:0; font-weight:normal; font-size:12px;">Show</label>
        </div>
      </div>
      <div class="form-group" style="${s.showLogo !== false ? '' : 'display:none;'}">
        <input type="file" accept="image/*" onchange="handleLogoUpload(event, ${i})">
      </div>
      <div class="form-group">
        <label>Logo Size</label>
        <div class="range-group">
          <input type="range" min="60" max="180" value="${s.logoSize || 110}" oninput="setRange(${i}, 'logoSize', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.logoSize || 110}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Resource Title</label>
        <input type="text" class="input" value="${escAttr(s.title)}" oninput="updateField(${i}, 'title', this.value)">
      </div>
    `)}

    ${editorSection('Mockup Frame & Media', 'showcase-mockup-details', `
      <div class="form-group">
        <label>Frame Style</label>
        <select class="input" onchange="setField(${i}, 'frameStyle', this.value)">
          <option value="safari" ${s.frameStyle==='safari'?'selected':''}>Safari Browser</option>
          <option value="iphone" ${s.frameStyle==='iphone'?'selected':''}>iPhone with Dynamic Island</option>
          <option value="glass" ${s.frameStyle==='glass'?'selected':''}>Frosted Glass Card</option>
          <option value="none" ${s.frameStyle==='none'?'selected':''}>No Frame (Image Only)</option>
        </select>
      </div>
      <div class="form-group">
        <label>Mockup Width</label>
        <div class="range-group">
          <input type="range" min="260" max="1200" value="${s.mockupWidth || (s.frameStyle==='iphone'?320:800)}" oninput="setRange(${i}, 'mockupWidth', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.mockupWidth || (s.frameStyle==='iphone'?320:800)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      ${s.frameStyle !== 'iphone' ? `
      <div class="form-group">
        <label>Frame Aspect Ratio</label>
        <select class="input" onchange="setField(${i}, 'aspectRatio', this.value)">
          <option value="1.77" ${s.aspectRatio==='1.77'?'selected':''}>Wide (16:9)</option>
          <option value="1.6" ${s.aspectRatio==='1.6'?'selected':''}>Web standard (16:10)</option>
          <option value="1.33" ${s.aspectRatio==='1.33'?'selected':''}>Standard (4:3)</option>
          <option value="1.0" ${s.aspectRatio==='1.0'?'selected':''}>Square (1:1)</option>
        </select>
      </div>` : ''}
      <div class="form-group">
        <label>Media Format</label>
        <div class="item-style-selector">
          <button class="item-style-btn ${s.mediaType==='image'?'active':''}" onclick="setField(${i}, 'mediaType', 'image')">Image File</button>
          <button class="item-style-btn ${s.mediaType==='video'?'active':''}" onclick="setField(${i}, 'mediaType', 'video')">Video File</button>
        </div>
      </div>
      <div class="form-group">
        <label>Upload Media File</label>
        <input type="file" accept="${s.mediaType==='video'?'video/*':'image/*'}" onchange="handleMediaUpload(event, ${i})">
      </div>
      <div class="form-group">
        <label>Media Vertical Offset (Reframe)</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.mediaOffsetY !== undefined ? s.mediaOffsetY : 50}" oninput="setRange(${i}, 'mediaOffsetY', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.mediaOffsetY !== undefined ? s.mediaOffsetY : 50}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">%</span>
          </div>
        </div>
      </div>
    `)}

    ${editorSection('Link Pill', 'showcase-link-details', `
      <div class="form-group">
        <label>Pill Link Text</label>
        <input type="text" class="input" value="${escAttr(s.linkText)}" placeholder="e.g. framer.com" oninput="updateField(${i}, 'linkText', this.value)">
      </div>
      <div class="form-group">
        <label>Pill Background</label>
        <input type="color" class="input" value="${s.linkBgColor || '#fffef8'}" oninput="setColor(${i}, 'linkBgColor', this.value)">
      </div>
      <div class="form-group">
        <label>Pill Text Color</label>
        <input type="color" class="input" value="${s.linkTextColor || '#000000'}" oninput="setColor(${i}, 'linkTextColor', this.value)">
      </div>
    `)}
    `}

    ${editorSection('Typography', 'showcase-typo', `
      <div class="form-group">
        <label>Heading Font</label>
        ${generateFontSelect(s.fontHeading || 'Outfit', `setField(${i},'fontHeading',this.value); this.style.fontFamily=this.value`)}
      </div>
      <div class="form-group">
        <label>Body/Footer Font</label>
        ${generateFontSelect(s.fontBody || 'Inter', `setField(${i},'fontBody',this.value); this.style.fontFamily=this.value`)}
      </div>
      <div class="form-group">
        
        <div class="form-group">
          <label>Heading Text Color (Override)</label>
          <div style="display:flex; gap:8px;">
            <input type="color" class="input" style="padding:0; width:40px; height:40px;" value="${s.headingColor || '#000000'}" oninput="setColorLive(${i}, 'headingColor', this.value, this)">
            <input type="text" class="input" style="flex:1;" placeholder="Default Theme" value="${s.headingColor || ''}" oninput="setColorLive(${i}, 'headingColor', this.value, this)">
            <button class="btn btn-secondary" onclick="setField(${i}, 'headingColor', '')">Clear</button>
          </div>
        </div>
        <div class="form-group">
          <label>Subtitle & Body Color (Override)</label>
          <div style="display:flex; gap:8px;">
            <input type="color" class="input" style="padding:0; width:40px; height:40px;" value="${s.textColor || '#000000'}" oninput="setColorLive(${i}, 'textColor', this.value, this)">
            <input type="text" class="input" style="flex:1;" placeholder="Default Theme" value="${s.textColor || ''}" oninput="setColorLive(${i}, 'textColor', this.value, this)">
            <button class="btn btn-secondary" onclick="setField(${i}, 'textColor', '')">Clear</button>
          </div>
        </div>
        <div class="form-group">
          <label>Corner Text Color (Override)</label>
          <div style="display:flex; gap:8px;">
            <input type="color" class="input" style="padding:0; width:40px; height:40px;" value="${s.cornerColor || '#000000'}" oninput="setColorLive(${i}, 'cornerColor', this.value, this)">
            <input type="text" class="input" style="flex:1;" placeholder="Default Theme" value="${s.cornerColor || ''}" oninput="setColorLive(${i}, 'cornerColor', this.value, this)">
            <button class="btn btn-secondary" onclick="setField(${i}, 'cornerColor', '')">Clear</button>
          </div>
        </div>\n

        <label>Headline Size</label>
        <div class="range-group">
          <input type="range" min="28" max="112" value="${s.headingSize || 42}" oninput="setRange(${i}, 'headingSize', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.headingSize || 42}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Subtitle Size</label>
        <div class="range-group">
          <input type="range" min="12" max="64" value="${s.subtitleSize ?? Math.round((s.bodySize||18)*1.05)}" oninput="setRange(${i},'subtitleSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.subtitleSize ?? Math.round((s.bodySize||18)*1.05)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Step Number Size</label>
        <div class="range-group">
          <input type="range" min="10" max="64" value="${s.stepSize ?? Math.round((s.headingSize||42)*0.6)}" oninput="setRange(${i},'stepSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.stepSize ?? Math.round((s.headingSize||42)*0.6)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Top Corner Size (Header)</label>
        <div class="range-group">
          <input type="range" min="10" max="32" value="${s.headerSize ?? (s.bodySize||18)}" oninput="setRange(${i},'headerSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.headerSize ?? (s.bodySize||18)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Bottom Corner Size (Footer)</label>
        <div class="range-group">
          <input type="range" min="10" max="32" value="${s.footerSize ?? (s.bodySize||18)}" oninput="setRange(${i},'footerSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.footerSize ?? (s.bodySize||18)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Body Text Size</label>
        <div class="range-group">
          <input type="range" min="12" max="32" value="${s.bodyTextSize ?? (s.bodySize||18)}" oninput="setRange(${i},'bodyTextSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.bodyTextSize ?? (s.bodySize||18)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Callout Size</label>
        <div class="range-group">
          <input type="range" min="10" max="48" value="${s.calloutSize ?? Math.max(14, (s.bodySize||20)-2)}" oninput="setRange(${i},'calloutSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.calloutSize ?? Math.max(14, (s.bodySize||20)-2)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>List Item Size</label>
        <div class="range-group">
          <input type="range" min="10" max="48" value="${s.itemSize ?? (s.bodySize||20)}" oninput="setRange(${i},'itemSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.itemSize ?? (s.bodySize||20)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>CTA Button Size</label>
        <div class="range-group">
          <input type="range" min="10" max="48" value="${s.ctaSize ?? Math.max(13, (s.bodySize||20)-3)}" oninput="setRange(${i},'ctaSize',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.ctaSize ?? Math.max(13, (s.bodySize||20)-3)}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
    `)}

    ${editorSection('Layout Settings', 'showcase-layout', `
      <div class="form-group">
        <label>Text Alignment</label>
        <div style="display:flex;gap:10px;">
          <button class="align-btn ${s.textAlign==='left'?'active':''}" onclick="setField(${i},'textAlign','left')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="15" y1="12" x2="3" y2="12"/><line x1="17" y1="18" x2="3" y2="18"/></svg>
          </button>
          <button class="align-btn ${(s.textAlign==='center'||!s.textAlign)?'active':''}" onclick="setField(${i},'textAlign','center')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="19" y1="12" x2="5" y2="12"/><line x1="17" y1="18" x2="7" y2="18"/></svg>
          </button>
          <button class="align-btn ${s.textAlign==='right'?'active':''}" onclick="setField(${i},'textAlign','right')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="12" x2="9" y2="12"/><line x1="21" y1="18" x2="7" y2="18"/></svg>
          </button>
        </div>
      </div>
      <div class="form-group">
        <label>Highlighted Word Style</label>
        <select class="input" onchange="setField(${i}, 'textEffect', this.value)">
          <option value="solid" ${s.textEffect!=='gradient'?'selected':''}>Solid Color</option>
          <option value="gradient" ${s.textEffect==='gradient'?'selected':''}>Glowing Gradient</option>
        </select>
      </div>
      <div class="form-group">
        <label>Vertical Position</label>
        <div style="display:flex;gap:10px;">
          <button class="align-btn ${s.verticalAlign==='top'?'active':''}" onclick="setField(${i},'verticalAlign','top')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 5 5 12"/></svg>
          </button>
          <button class="align-btn ${(s.verticalAlign==='center'||!s.verticalAlign)?'active':''}" onclick="setField(${i},'verticalAlign','center')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="2"/><line x1="12" y1="4" x2="12" y2="8"/><line x1="12" y1="16" x2="12" y2="20"/></svg>
          </button>
          <button class="align-btn ${s.verticalAlign==='bottom'?'active':''}" onclick="setField(${i},'verticalAlign','bottom')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>
          </button>
        </div>
      </div>
    `)}

    ${editorSection('Spacing & Margins', 'showcase-spacing', `
      ${s.slideType !== 'cover' ? `
      <div class="form-group">
        <label>Space below Logo / Top margin</label>
        <div class="range-group">
          <input type="range" min="10" max="120" value="${s.spaceLogo ?? 36}" oninput="setRange(${i}, 'spaceLogo', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceLogo ?? 36}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below Title</label>
        <div class="range-group">
          <input type="range" min="10" max="120" value="${s.spaceHeading ?? 28}" oninput="setRange(${i}, 'spaceHeading', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceHeading ?? 28}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below Mockup</label>
        <div class="range-group">
          <input type="range" min="10" max="120" value="${s.spaceMockup ?? 35}" oninput="setRange(${i}, 'spaceMockup', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceMockup ?? 35}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      ` : `
      <div class="form-group">
        <label>Noise/Grain (Cinematic)</label>
        <div style="display:flex;align-items:center;gap:8px;">
          <input type="range" class="input" min="0" max="100" value="${s.bgNoise || 0}" onchange="setField(${i}, 'bgNoise', this.value)" oninput="this.nextElementSibling.textContent=this.value+'%'">
          <span style="font-size:12px;color:var(--app-text-muted);width:30px;">${s.bgNoise || 0}%</span>
        </div>
      </div>
      <hr style="border:none;border-top:1px solid var(--app-border);margin:15px 0;">
      <div class="form-group">
        <label>Space below Cover Heading</label>
        <div class="range-group">
          <input type="range" min="10" max="120" value="${s.spaceMockup ?? 35}" oninput="setRange(${i}, 'spaceMockup', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceMockup ?? 35}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      `}
      <div class="form-group">
        <label>Space below Subtitle</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceSubtitle??28}" oninput="setRange(${i},'spaceSubtitle',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceSubtitle??28}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below Body Text</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceBody??32}" oninput="setRange(${i},'spaceBody',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceBody??32}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below Items</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceItems??28}" oninput="setRange(${i},'spaceItems',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceItems??28}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Space below Callout</label>
        <div class="range-group">
          <input type="range" min="0" max="100" value="${s.spaceCallout??20}" oninput="setRange(${i},'spaceCallout',this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.spaceCallout??20}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group" style="margin-top:15px; border-top:1px solid var(--app-border); padding-top:10px">
        <label>Padding Horizontal</label>
        <div class="range-group">
          <input type="range" min="20" max="120" value="${s.paddingX || 56}" oninput="setRange(${i}, 'paddingX', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.paddingX || 56}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Padding Vertical</label>
        <div class="range-group">
          <input type="range" min="20" max="120" value="${s.paddingY || 48}" oninput="setRange(${i}, 'paddingY', this.value)">
          <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${s.paddingY || 48}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
        </div>
      </div>
    `)}

    ${editorSection('Additional Content', 'showcase-content', `
      <div class="form-group">
        <label>Subtitle</label>
        <textarea class="input" rows="2" oninput="updateField(${i},'subtitle',this.value)">${esc(s.subtitle)}</textarea>
      </div>
      <div class="form-group">
        <label>Body Text</label>
        <textarea class="input" rows="2" oninput="updateField(${i},'bodyText',this.value)">${esc(s.bodyText)}</textarea>
      </div>
      <div class="form-group">
        <label>Callout Text</label>
        <textarea class="input" rows="2" oninput="updateField(${i},'callout',this.value)">${esc(s.callout)}</textarea>
      </div>
    `)}

    ${editorSection('List Items', 'showcase-items', `
      <div class="item-style-selector">
        <button class="item-style-btn ${s.itemStyle==='numbered'?'active':''}" onclick="setItemStyle(${i},'numbered')">Numbered</button>
        <button class="item-style-btn ${s.itemStyle==='badge'?'active':''}" onclick="setItemStyle(${i},'badge')">Badge / Timeline</button>
      </div>
      <div class="items-list">${(s.items||[]).map((it, j) => `
        <div class="item-row">
          <input type="text" class="input item-label-input" value="${escAttr(it.label)}" oninput="updateItem(${i},${j},'label',this.value)" spellcheck="false">
          <input type="text" class="input item-text-input" value="${escAttr(it.text)}" oninput="updateItem(${i},${j},'text',this.value)">
          <button class="item-remove-btn" onclick="removeItem(${i},${j})" title="Remove">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>`).join('')}
      </div>
      <button class="add-item-btn" onclick="addItem(${i})">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Item
      </button>
    `)}

    ${editorSection('Floating Images', 'showcase-images', `
      <div class="image-upload-area">
        <input type="file" id="imageUploadInputShowcase" accept="image/*" style="display:none" onchange="handleImageUpload(event,${i})">
        <button class="image-upload-btn" onclick="document.getElementById('imageUploadInputShowcase').click()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          Upload Image
        </button>
      </div>
      <div class="image-list">${(s.images||[]).map((img, j) => {
        const h = Math.round(img.width / (img.aspectRatio || 1));
        const sel = img.id === selectedImageId ? 'selected' : '';
        return `<div class="image-card ${sel}">
          <div class="image-card-header" onclick="selectImage('${img.id}')">
            <img src="${img.src}" class="image-card-thumb" alt="">
            <div class="image-card-info">
              <div class="image-card-name">Image ${j + 1}</div>
              <div class="image-card-size">${img.width}\u00d7${h}px</div>
            </div>
            <div class="image-card-actions">
              <button class="btn btn-sm btn-ghost btn-danger" onclick="event.stopPropagation();deleteImage(${i},'${img.id}')" title="Delete">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          ${img.id === selectedImageId ? `
          <div class="image-card-body">
            <div class="form-group" style="margin-bottom:8px">
              <label style="font-size:11px">Width</label>
              <div class="range-group">
                <input type="range" min="50" max="800" value="${img.width}" oninput="updateImageSize(${i},'${img.id}',this.value)">
                <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${img.width}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:8px">
              <label style="font-size:11px">Corner Radius</label>
              <div class="range-group">
                <input type="range" min="0" max="100" value="${img.borderRadius||0}" oninput="updateImageRadius(${i},'${img.id}',this.value)">
                <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${img.borderRadius||0}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)">px</span>
          </div>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:8px">
              <label style="font-size:11px">Opacity</label>
              <div class="range-group">
                <input type="range" min="0" max="1" step="0.1" value="${img.opacity!=null?img.opacity:1}" oninput="updateImageOpacity(${i},'${img.id}',this.value)">
                <div style="display:flex;align-items:center;gap:2px">
            <input type="number" class="range-number-input" value="${img.opacity!=null?img.opacity:1}" oninput="this.parentElement.previousElementSibling.value=this.value; this.parentElement.previousElementSibling.dispatchEvent(new Event('input'))">
            <span style="font-size:10px;color:var(--app-text-muted)"></span>
          </div>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:0">
              <label style="font-size:11px">Layer Position</label>
              <div class="theme-selector" style="margin-top:4px">
                <button class="theme-btn ${img.layer!=='back'?'active':''}" onclick="updateImageLayer(${i},'${img.id}','front')" style="padding:4px 8px;font-size:11px">Front</button>
                <button class="theme-btn ${img.layer==='back'?'active':''}" onclick="updateImageLayer(${i},'${img.id}','back')" style="padding:4px 8px;font-size:11px">Back</button>
              </div>
            </div>
          </div>
          ` : ''}
        </div>`;
      }).join('')}</div>
    `)}

    ${editorSection('Header & Footer Elements', 'showcase-headerfooter', `
      <div class="form-group">
        <label>Category Tag</label>
        <input type="text" class="input" value="${escAttr(s.categoryTag)}" oninput="updateField(${i}, 'categoryTag', this.value)">
      </div>
      <div class="form-group">
        <label>Center Step Label (e.g. 07)</label>
        <input type="text" class="input" value="${escAttr(s.stepLabel)}" placeholder="e.g. 07" oninput="updateField(${i}, 'stepLabel', this.value)">
      </div>
      <div class="toggle-row">
        <span class="toggle-label">Show Handle</span>
        <div class="toggle-switch ${s.showHandle !== false ? 'active' : ''}" onclick="toggleField(${i},'showHandle')"></div>
      </div>
      <div class="toggle-row">
        <span class="toggle-label">Show Swipe Indicator</span>
        <div class="toggle-switch ${s.swipeIndicator !== false ? 'active' : ''}" onclick="toggleField(${i},'swipeIndicator')"></div>
      </div>
      ${s.swipeIndicator !== false ? `
      <div class="form-group" style="margin-top: 10px;">
        <label>Swipe text</label>
        <input type="text" class="input" value="${escAttr(s.swipeText || 'Swipe')}" oninput="updateField(${i}, 'swipeText', this.value)">
      </div>` : ''}
    `)}
  `;

  restoreCollapsedSections();
}

function editorSection(title, id, content) {
  return `<div class="editor-section" data-section="${id}">
    <div class="editor-section-title" onclick="toggleSection('${id}')">
      ${title}
      <svg class="toggle-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
    </div>
    <div class="editor-section-content">${content}</div>
  </div>`;
}

// Collapsed section memory
let collapsedSections = new Set();
// Auto collapse some by default
if (collapsedSections.size === 0) {
  collapsedSections.add('content');
  collapsedSections.add('items');
  collapsedSections.add('cta');
  collapsedSections.add('showcase-spacing');
  collapsedSections.add('showcase-headerfooter');
  collapsedSections.add('showcase-typo');
}

function toggleSection(id) {
  if (collapsedSections.has(id)) collapsedSections.delete(id);
  else collapsedSections.add(id);
  const el = document.querySelector(`[data-section="${id}"]`);
  if (el) el.classList.toggle('collapsed', collapsedSections.has(id));
}

function restoreCollapsedSections() {
  collapsedSections.forEach(id => {
    const el = document.querySelector(`[data-section="${id}"]`);
    if (el) el.classList.add('collapsed');
  });
}


// ——— EDITOR HANDLERS ———
function setTheme(t) { state.slides[state.currentSlideIndex].theme = t; saveState(); renderAll(); }

function setField(idx, field, value) {
  state.slides[idx][field] = value; saveState(); renderAll();
}

function setColor(idx, field, value) {
  state.slides[idx][field] = value; saveState(); renderPreview();
}

function setColorLive(idx, field, value, element) {
  state.slides[idx][field] = value;
  if (element) {
    if (element.nextElementSibling && element.nextElementSibling.tagName === 'INPUT') {
      element.nextElementSibling.value = value;
    } else if (element.previousElementSibling && element.previousElementSibling.type === 'color') {
      element.previousElementSibling.value = value;
    }
  }
  saveState();
  renderPreview();
}

function setRange(idx, field, value) {
  state.slides[idx][field] = parseInt(value);
  saveState(); renderPreview();
  const rangeGroups = dom.editorBody.querySelectorAll('.range-group');
  rangeGroups.forEach(rg => {
    const inp = rg.querySelector('input[type="range"]');
    const numInp = rg.querySelector('.range-number-input');
    if (inp && numInp && document.activeElement !== numInp) {
      numInp.value = inp.value;
    }
  });
}

function toggleField(idx, field) {
  state.slides[idx][field] = !(state.slides[idx][field] !== false);
  saveState(); renderAll();
}

function setItemStyle(idx, style) { state.slides[idx].itemStyle = style; saveState(); renderAll(); }

function updateField(idx, field, value) {
  state.slides[idx][field] = value; saveState(); renderPreview();
  if (field === 'heading' || field === 'stepLabel' || field === 'title') renderSlideList();
  if (field === 'showTitle') renderSlideSettings();
}

function updateItem(idx, itemIdx, field, value) {
  state.slides[idx].items[itemIdx][field] = value; saveState(); renderPreview();
}

function addItem(idx) {
  const items = state.slides[idx].items || [];
  items.push({ label: String(items.length + 1).padStart(2, '0'), text: 'New item' });
  state.slides[idx].items = items; saveState(); renderAll();
}

function removeItem(idx, itemIdx) {
  state.slides[idx].items.splice(itemIdx, 1); saveState(); renderAll();
}

function updateArrowItems(idx, value) {
  state.slides[idx].arrowItems = value.split('\n').filter(l => l.trim()); saveState(); renderPreview();
}

function updateEngagementBtn(slideIdx, btnIdx, value) {
  state.slides[slideIdx].engagementButtons[btnIdx].text = value;
  saveState(); renderPreview();
}


// ——— FILE UPLOADS ———
function handleImageUpload(e, slideIdx) {
  const file = e.target.files[0];
  if (!file) return;
  compressImage(file, 800, 800, 0.6).then(base64 => {
    const img = new Image();
    img.onload = () => {
      const ar = img.width / img.height;
      const w = Math.min(400, img.width);
      const imageObj = {
        id: 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        src: base64,
        x: 80, y: 300,
        width: w, aspectRatio: ar,
        opacity: 1, borderRadius: 0,
        layer: 'front',
      };
      if (!state.slides[slideIdx].images) state.slides[slideIdx].images = [];
      state.slides[slideIdx].images.push(imageObj);
      selectedImageId = imageObj.id;
      saveState(); renderAll();
      showToast('Image added \u2014 drag to reposition', 'success');
    };
    img.src = base64;
  });
  e.target.value = '';
}

function handleLogoUpload(e, slideIdx) {
  const file = e.target.files[0];
  if (!file) return;
  compressImage(file, 800, 800, 0.6).then(base64 => {
    state.slides[slideIdx].logoSrc = base64;
    saveState(); renderAll();
    showToast('Logo uploaded', 'success');
  });
}

function handleMediaUpload(e, slideIdx) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.type.startsWith('video/')) {
    const reader = new FileReader();
    reader.onload = (event) => {
      state.slides[slideIdx].mediaSrc = event.target.result;
      state.slides[slideIdx].mediaType = 'video';
      saveState(); renderAll();
      showToast('Showcase video uploaded', 'success');
    };
    reader.readAsDataURL(file);
  } else {
    compressImage(file, 800, 800, 0.6).then(base64 => {
      state.slides[slideIdx].mediaSrc = base64;
      state.slides[slideIdx].mediaType = 'image';
      saveState(); renderAll();
      showToast('Showcase image uploaded', 'success');
    });
  }
}

function handleCoverImageUpload(e, slideIdx) {
  const file = e.target.files[0];
  if (!file) return;
  compressImage(file, 800, 800, 0.6).then(base64 => {
    state.slides[slideIdx].coverImage = base64;
    saveState(); renderAll();
    showToast('Cover image uploaded', 'success');
  });
}

function handleFollowAvatarUpload(e, slideIdx) {
  const file = e.target.files[0];
  if (!file) return;
  compressImage(file, 400, 400, 0.6).then(base64 => {
    state.slides[slideIdx].followAvatar = base64;
    saveState(); renderAll();
    showToast('Follow avatar uploaded', 'success');
  });
}

function handleSlideBgUpload(e, slideIdx) {
  const file = e.target.files[0];
  if (!file) return;
  compressImage(file, 800, 800, 0.6).then(base64 => {
    state.slides[slideIdx].bgCustomSrc = base64;
    saveState(); renderAll();
    showToast('Slide background updated', 'success');
  });
}

function handleGlobalBgUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  compressImage(file, 800, 800, 0.6).then(base64 => {
    state.settings.showcaseBgImage = base64;
    saveState();
    renderPreview();
    updateGlobalBgButtons();
    showToast('Global showcase background updated', 'success');
  });
}

function clearGlobalBg() {
  state.settings.showcaseBgImage = '';
  saveState();
  renderPreview();
  updateGlobalBgButtons();
  showToast('Global showcase background cleared', 'info');
}

function updateGlobalBgButtons() {
  const btn = $('#clearGlobalBgBtn');
  if (btn) {
    btn.style.display = state.settings.showcaseBgImage ? 'inline-block' : 'none';
  }
}

function deleteImage(slideIdx, imgId) {
  const slide = state.slides[slideIdx];
  slide.images = (slide.images || []).filter(img => img.id !== imgId);
  if (selectedImageId === imgId) selectedImageId = null;
  saveState(); renderAll();
  showToast('Image removed', 'success');
}

function deleteSelectedImage() {
  if (!selectedImageId) return;
  deleteImage(state.currentSlideIndex, selectedImageId);
}

function selectImage(imgId) {
  selectedImageId = imgId;
  updateImageSelection();
  renderSidebar();
}

window.updateImageSize = function(slideIdx, imgId, val) {
  const img = state.slides[slideIdx].images.find(i => i.id === imgId);
  if (img) { img.width = parseInt(val); saveState(); renderAll(); }
};
window.updateImageRadius = function(slideIdx, imgId, val) {
  const img = state.slides[slideIdx].images.find(i => i.id === imgId);
  if (img) { img.borderRadius = parseInt(val); saveState(); renderAll(); }
};
window.updateImageOpacity = function(slideIdx, imgId, val) {
  const img = state.slides[slideIdx].images.find(i => i.id === imgId);
  if (img) { img.opacity = parseFloat(val); saveState(); renderAll(); }
};
window.updateImageLayer = function(slideIdx, imgId, layerStr) {
  const img = state.slides[slideIdx].images.find(i => i.id === imgId);
  if (img) { img.layer = layerStr; saveState(); renderAll(); }
};

function setImageProp(imgId, prop, value) {
  const slide = state.slides[state.currentSlideIndex];
  const img = (slide.images || []).find(i => i.id === imgId);
  if (!img) return;
  img[prop] = value;
  saveState(); renderPreview();
  const rangeGroups = dom.editorBody.querySelectorAll('.range-group');
  rangeGroups.forEach(rg => {
    const inp = rg.querySelector('input[type="range"]');
    const disp = rg.querySelector('.range-value');
    if (inp && disp) {
      const label = rg.closest('.form-group')?.querySelector('label')?.textContent?.trim() || '';
      if (label === 'Opacity') disp.textContent = inp.value + '%';
      else disp.textContent = inp.value + 'px';
    }
  });
}


// ——— DRAG & DROP (Images) ———
function handlePreviewMouseDown(e) {
  if (state.activeTab === 'showcase') return;
  const wrapper = e.target.closest('.slide-image-wrapper');
  if (!wrapper) return;

  const imgId = wrapper.dataset.imageId;
  const isResize = e.target.closest('.resize-handle');

  selectedImageId = imgId;
  updateImageSelection();

  if (isResize) {
    startResize(e, imgId);
  } else {
    startDrag(e, imgId);
  }
}

function startDrag(e, imgId) {
  e.preventDefault();
  const slide = state.slides[state.currentSlideIndex];
  const img = (slide.images || []).find(i => i.id === imgId);
  if (!img) return;

  dragState = {
    type: 'move', imageId: imgId,
    startX: e.clientX, startY: e.clientY,
    origX: img.x, origY: img.y,
  };

  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

function startResize(e, imgId) {
  e.preventDefault();
  e.stopPropagation();
  const slide = state.slides[state.currentSlideIndex];
  const img = (slide.images || []).find(i => i.id === imgId);
  if (!img) return;

  dragState = {
    type: 'resize', imageId: imgId,
    startX: e.clientX, startY: e.clientY,
    origWidth: img.width,
  };

  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

function onDragMove(e) {
  if (!dragState) return;
  e.preventDefault();
  const slide = state.slides[state.currentSlideIndex];
  const img = (slide.images || []).find(i => i.id === dragState.imageId);
  if (!img) return;

  const scale = currentPreviewScale;
  const dx = (e.clientX - dragState.startX) / scale;
  const dy = (e.clientY - dragState.startY) / scale;

  if (dragState.type === 'move') {
    img.x = Math.round(dragState.origX + dx);
    img.y = Math.round(dragState.origY + dy);
    const el = dom.previewWrapper.querySelector(`[data-image-id="${dragState.imageId}"]`);
    if (el) { el.style.left = img.x + 'px'; el.style.top = img.y + 'px'; }
  } else if (dragState.type === 'resize') {
    const newW = Math.max(30, Math.round(dragState.origWidth + dx));
    img.width = newW;
    const el = dom.previewWrapper.querySelector(`[data-image-id="${dragState.imageId}"]`);
    if (el) {
      el.style.width = newW + 'px';
      el.style.height = Math.round(newW / (img.aspectRatio || 1)) + 'px';
    }
  }
}

function onDragEnd() {
  if (!dragState) return;
  dragState = null;
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragEnd);
  saveState();
  renderEditor();
}


// ——— DOWNLOAD ———
async function downloadSlide(index) {
  showLoading('Generating image...');
  try {
    const slide = state.slides[index];
    const html = generateSlideHTML(slide, index, state.slides.length, true);
    const canvas = await renderSlideToCanvas(html);
    const blob = await canvasToBlob(canvas);
    downloadBlob(blob, `carousel-slide-${String(index+1).padStart(2,'0')}.png`);
    showToast(`Slide ${index+1} downloaded!`, 'success');
  } catch (err) {
    console.error(err);
    showToast('Failed to generate image.', 'error');
  } finally { hideLoading(); }
}

async function downloadAllSlides() {
  if (!state.slides.length) return;
  showLoading(`Generating ${state.slides.length} images...`);
  try {
    for (let i = 0; i < state.slides.length; i++) {
      dom.loadingText.textContent = `Slide ${i+1} of ${state.slides.length}...`;
      const slide = state.slides[i];
      const html = generateSlideHTML(slide, i, state.slides.length, true);
      const canvas = await renderSlideToCanvas(html);
      const blob = await canvasToBlob(canvas);
      downloadBlob(blob, `carousel-slide-${String(i+1).padStart(2,'0')}.png`);
      await delay(350);
    }
    showToast(`All ${state.slides.length} slides downloaded!`, 'success');
  } catch (err) {
    console.error(err);
    showToast('Error downloading. Try individually.', 'error');
  } finally { hideLoading(); }
}

function renderSlideToCanvas(html) {
  return new Promise((resolve, reject) => {
    const container = dom.renderContainer;
    container.innerHTML = html;
    const slideEl = container.querySelector('.carousel-slide');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.zIndex = '-1';

    setTimeout(() => {
      html2canvas(slideEl, {
        width: 1080, height: 1350,
        scale: 2, backgroundColor: null,
        useCORS: true, logging: false,
        allowTaint: true,
      }).then(canvas => { container.innerHTML = ''; resolve(canvas); })
        .catch(err => { container.innerHTML = ''; reject(err); });
    }, 500); // 500ms delay to ensure all custom fonts are loaded
  });
}

function canvasToBlob(canvas) { return new Promise(r => canvas.toBlob(r, 'image/png', 1.0)); }

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


// ——— UTILITIES ———
function esc(str) { return !str ? '' : str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escAttr(str) { return !str ? '' : str.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }



function showLoading(text) { dom.loadingText.textContent = text || 'Processing...'; dom.loadingOverlay.style.display = 'flex'; }
function hideLoading() { dom.loadingOverlay.style.display = 'none'; }

// Expose to inline handlers
window.selectSlide = selectSlide;
window.setTheme = setTheme;
window.setField = setField;
window.setRange = setRange;
window.toggleField = toggleField;
window.setItemStyle = setItemStyle;
window.updateField = updateField;
window.updateItem = updateItem;
window.addItem = addItem;
window.removeItem = removeItem;
window.updateArrowItems = updateArrowItems;
window.handleImageUpload = handleImageUpload;
window.deleteImage = deleteImage;
window.selectImage = selectImage;
window.setImageProp = setImageProp;
window.toggleSection = toggleSection;
window.setColor = setColor;
window.setColorLive = setColorLive;
window.handleCoverImageUpload = handleCoverImageUpload;
function applyStylesToAll() {
  const currentSlide = state.slides[state.currentSlideIndex];
  if (!currentSlide) return;
  
  if (!confirm("This will overwrite the colors, fonts, spacing, and background of ALL slides with the current slide's settings. Continue?")) return;

  state.slides.forEach(slide => {
    slide.theme = currentSlide.theme;
    slide.bgType = currentSlide.bgType;
    slide.bgColor = currentSlide.bgColor;
    slide.bgCustomSrc = currentSlide.bgCustomSrc;
    slide.bgBlur = currentSlide.bgBlur;
    slide.bgOverlay = currentSlide.bgOverlay;
    slide.bgNoise = currentSlide.bgNoise;
    slide.textEffect = currentSlide.textEffect;
    
    slide.fontHeading = currentSlide.fontHeading;
    slide.fontSubtitle = currentSlide.fontSubtitle;
    slide.fontBody = currentSlide.fontBody;
    slide.fontList = currentSlide.fontList;
    
    slide.headingSize = currentSlide.headingSize;
    slide.bodySize = currentSlide.bodySize;
    
    slide.textAlign = currentSlide.textAlign;
    slide.verticalAlign = currentSlide.verticalAlign;
    slide.paddingX = currentSlide.paddingX;
    slide.paddingY = currentSlide.paddingY;
    
    slide.spaceHeading = currentSlide.spaceHeading;
    slide.spaceSubtitle = currentSlide.spaceSubtitle;
    slide.spaceBody = currentSlide.spaceBody;
    slide.spaceItems = currentSlide.spaceItems;
    slide.spaceLogo = currentSlide.spaceLogo;
    slide.spaceMockup = currentSlide.spaceMockup;
    slide.spaceCallout = currentSlide.spaceCallout;

    // Toggle flags
    slide.showHeaderLine = currentSlide.showHeaderLine;
    slide.showSectionDivider = currentSlide.showSectionDivider;
    slide.showWatermark = currentSlide.showWatermark;
    slide.showHandle = currentSlide.showHandle;
    slide.showLogo = currentSlide.showLogo;
    
    // Color overrides
    slide.headingColor = currentSlide.headingColor;
    slide.textColor = currentSlide.textColor;
    slide.cornerColor = currentSlide.cornerColor;
  });
  
  saveState(true);
  renderAll();
}

window.applyStylesToAll = applyStylesToAll;
window.switchTab = switchTab;
window.handleLogoUpload = handleLogoUpload;
window.handleMediaUpload = handleMediaUpload;
window.handleSlideBgUpload = handleSlideBgUpload;
window.handleGlobalBgUpload = handleGlobalBgUpload;
window.clearGlobalBg = clearGlobalBg;
window.updateEngagementBtn = updateEngagementBtn;
window.handleFollowAvatarUpload = handleFollowAvatarUpload;
window.handleDragStart = handleDragStart;
window.handleDragOver = handleDragOver;
window.handleDrop = handleDrop;
window.handleDragEnd = handleDragEnd;

// --- AI ASSISTANT LOGIC ---
window.openAiModal = function() {
  const overlay = document.getElementById('aiModalOverlay');
  if(overlay) {
    overlay.style.display = 'flex';
    document.getElementById('aiProvider').value = localStorage.getItem('carousel_ai_provider') || 'openrouter';
    document.getElementById('aiApiKey').value = localStorage.getItem('carousel_ai_key') || 'sk-or-your-api-key-here';
    window.updateAiModels();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('openAiModalBtn');
  if(btn) {
    btn.addEventListener('click', window.openAiModal);
  }
  // Auto-save the default key if not already saved
  if (!localStorage.getItem('carousel_ai_key')) {
    localStorage.setItem('carousel_ai_key', 'sk-or-your-api-key-here');
    localStorage.setItem('carousel_ai_provider', 'openrouter');
  }
});

window.closeAiModal = function() {
  document.getElementById('aiModalOverlay').style.display = 'none';
};

window.saveAiKey = function() {
  localStorage.setItem('carousel_ai_key', document.getElementById('aiApiKey').value.trim());
};

window.updateAiModels = function() {
  const provider = document.getElementById('aiProvider').value;
  const modelSelect = document.getElementById('aiModel');
  localStorage.setItem('carousel_ai_provider', provider);
  modelSelect.innerHTML = '';
  if (provider === 'openrouter') {
    modelSelect.innerHTML = `
      <optgroup label="🔥 Best Free Vision Models (Image + Text)">
        <option value="google/gemma-4-31b-it:free">Google Gemma 4 31B (Vision, Free)</option>
        <option value="google/gemma-4-26b-a4b-it:free">Google Gemma 4 26B (Vision, Free)</option>
        <option value="qwen/qwen-2.5-vl-72b-instruct:free">Qwen 2.5 VL 72B (Vision, Free)</option>
        <option value="qwen/qwen-2.5-vl-32b-instruct:free">Qwen 2.5 VL 32B (Vision, Free)</option>
      </optgroup>
      <optgroup label="📝 Best Free Text Models (Writing/Marketing)">
        <option value="deepseek/deepseek-r1:free">DeepSeek R1 (Reasoning, Free)</option>
        <option value="qwen/qwen3-32b:free">Qwen 3 32B (Free)</option>
        <option value="qwen/qwen3-14b:free">Qwen 3 14B (Free)</option>
        <option value="qwen/qwen3-coder:free">Qwen 3 Coder (Free)</option>
        <option value="deepseek/deepseek-chat-v3-0324:free">DeepSeek Chat V3 (Free)</option>
        <option value="minimax/minimax-m1-80k:free">MiniMax M1 80K (Free)</option>
      </optgroup>
      <optgroup label="🤖 Auto Router">
        <option value="openrouter/auto">Auto (Best Available)</option>
      </optgroup>
      <optgroup label="💰 Paid Models (if you have credits)">
        <option value="anthropic/claude-sonnet-4">Claude Sonnet 4</option>
        <option value="openai/gpt-4o">OpenAI GPT-4o</option>
        <option value="google/gemini-2.5-flash">Gemini 2.5 Flash</option>
      </optgroup>
    `;
  } else {
    modelSelect.innerHTML = `
      <option value="gemini-2.5-flash">Gemini 2.5 Flash (Free)</option>
      <option value="gemini-2.0-flash">Gemini 2.0 Flash (Free)</option>
      <option value="gemini-1.5-pro-latest">Gemini 1.5 Pro (Free)</option>
    `;
  }
};

window.generateAiCarousel = async function() {
  const provider = document.getElementById('aiProvider').value || localStorage.getItem('carousel_ai_provider') || 'openrouter';
  const key = document.getElementById('aiApiKey').value.trim() || localStorage.getItem('carousel_ai_key');
  const model = document.getElementById('aiModel').value;
  const prompt = document.getElementById('aiPrompt').value.trim();
  const btn = document.getElementById('aiGenerateBtn');

  if (!key) return alert("Please enter your API Key first.");
  if (!prompt) return alert("Please enter a prompt.");

  btn.disabled = true;
  btn.innerText = 'Generating... (Takes ~15s)';

  const systemPrompt = `You are a world-class social media copywriter. Write a 5-10 slide carousel based on the user's prompt. 
You MUST respond with pure JSON in this exact format, with NO markdown formatting around it:
{
  "slides": [
    {
      "slideType": "text", // use "text", "resource", "engagement", or "outro"
      "stepLabel": "HOOK", // e.g. HOOK, STEP 1, BONUS, etc.
      "title": "Main bold heading",
      "subtitle": "Optional subheading",
      "body": "Paragraph body text. Keep it punchy.",
      "callout": "Optional highlighted callout box"
    }
  ]
}`;

  try {
    let resultJsonStr = "";

    if (provider === 'openrouter') {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt }
          ],
          response_format: { type: "json_object" }
        })
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      resultJsonStr = data.choices[0].message.content;
    } else if (provider === 'gemini') {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + key, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { response_mime_type: "application/json" }
        })
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      resultJsonStr = data.candidates[0].content.parts[0].text;
    }

    resultJsonStr = resultJsonStr.replace(/```json/g, '').replace(/```/g, '').trim();
    const resultData = JSON.parse(resultJsonStr);

    if (resultData && resultData.slides && resultData.slides.length > 0) {
      state.slides = resultData.slides.map(aiSlide => ({
        ...state.slides[0], // Keep current theme/colors
        id: 's_' + Date.now() + Math.random(),
        slideType: aiSlide.slideType || 'text',
        stepLabel: aiSlide.stepLabel || '',
        title: aiSlide.title || '',
        subtitle: aiSlide.subtitle || '',
        body: aiSlide.body || '',
        callout: aiSlide.callout || '',
        items: [],
        images: []
      }));
      state.currentSlideIndex = 0;
      saveState();
      renderAll();
      closeAiModal();
    } else {
      alert("AI did not return a valid carousel format.");
    }
  } catch (e) {
    console.error(e);
    alert("Error generating carousel: " + e.message);
  } finally {
    btn.disabled = false;
    btn.innerText = 'Generate Carousel';
  }
};

// ? AI REMIX CAROUSEL LOGIC ?

window.handleRemixFiles = async function(files) {
  if (!files || files.length === 0) return;
  const maxImages = 10;
  
  const filesArray = Array.from(files).slice(0, maxImages);
  remixImages = [];
  const thumbnailContainer = document.getElementById('remixThumbnails');
  thumbnailContainer.innerHTML = '';
  document.getElementById('remixGenerateBtn').style.display = 'none';

  for (let i = 0; i < filesArray.length; i++) {
    const file = filesArray[i];
    if (!file.type.startsWith('image/')) continue;

    const base64 = await resizeAndCompressImage(file, 800, 800);
    remixImages.push({
      mimeType: file.type,
      data: base64.split(',')[1] // Base64 data only
    });

    const img = document.createElement('img');
    img.src = base64;
    img.style.width = '80px';
    img.style.height = '80px';
    img.style.objectFit = 'cover';
    img.style.borderRadius = '8px';
    img.style.border = '1px solid var(--app-border)';
    thumbnailContainer.appendChild(img);
  }

  if (remixImages.length > 0) {
    document.getElementById('remixGenerateBtn').style.display = 'inline-flex';
  }
};

window.resizeAndCompressImage = function(file, maxWidth, maxHeight) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
};

window.generateRemixCarousel = async function(isAppending = false) {
  const provider = document.getElementById('aiProvider').value || localStorage.getItem('carousel_ai_provider') || 'openrouter';
  const key = document.getElementById('aiApiKey').value.trim() || localStorage.getItem('carousel_ai_key');
  const model = document.getElementById('aiModel').value;
  const btn = document.getElementById('remixGenerateBtn');

  if (!key) return alert("Please set your AI API key in 'Configure AI Model & API Key' first.");
  if (remixImages.length === 0) return alert("Please upload at least one image.");

  btn.disabled = true;
  const ogText = btn.innerHTML;
  let countdown = 60;
  btn.innerText = 'Extracting... (' + countdown + 's remaining)';
  const timer = setInterval(() => {
    countdown--;
    if (countdown > 0) {
      btn.innerText = 'Extracting... (' + countdown + 's remaining)';
    } else {
      btn.innerText = 'Still working...';
    }
  }, 1000);

  // 90 second timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90000);

  const systemPrompt = `You are an expert at analyzing social media carousel screenshots. Your job is to extract the text from each slide image and intelligently categorize it into the correct content fields.

For EACH slide, analyze the visual hierarchy and determine:
- "categoryTag": The small top label/tag (e.g. "FOUNDATION", "SEO TIPS", "MARKETING"). Usually appears in brackets or caps at the very top. Leave empty string if none.
- "stepLabel": Step or slide numbering (e.g. "STEP 01", "TIP 3", "BONUS"). Usually small text above the heading. Leave empty string if none.
- "heading": The MAIN bold large heading text. This is the biggest, most prominent text on the slide. Use {curly braces} around any accent/colored word (e.g. "Fix your {foundation} before anything else.").
- "subtitle": A secondary line below or near the heading. Usually a short punchy sentence or tagline. Often in a different weight or style than the body. Leave empty string if none.
- "bodyText": Any paragraph/descriptive body text. Longer explanations or descriptions. Leave empty string if none. DO NOT put list items in here.
- "items": CRITICAL: Look very closely for ANY numbered lists (01, 02), bullet points, or sequential items. YOU MUST extract each individual list item into this array as a separate string. DO NOT skip list items! Use empty array [] ONLY if there are absolutely no lists.
- "itemStyle": "numbered" if items have numbers (01, 02, 1., 2.), "arrow" if items have arrows/checkmarks, or "numbered" as default.
- "callout": Any highlighted box, tip, quote, or emphasized text that stands apart from the body. Leave empty string if none.
- "ctaButton": Any call-to-action button text (e.g. "Learn More →", "Save this post", "2 hours. Zero excuses. →"). Leave empty string if none.

Rules:
1. Each image is ONE slide. Output one object per image in order.
2. Extract text EXACTLY as written (don't paraphrase).
3. Wrap accent/colored/highlighted words in the heading with {curly braces}.
4. If a slide is clearly an intro/hook slide, put the hook in "heading".
5. If a slide is clearly an outro/engagement slide, put the CTA in "ctaButton" and the closing message in "heading".
6. Keep items as individual strings, not combined into body text.

Respond with ONLY valid JSON, no markdown:
{"slides": [{"categoryTag": "", "stepLabel": "", "heading": "", "subtitle": "", "bodyText": "", "items": [], "itemStyle": "numbered", "callout": "", "ctaButton": ""}]}`;

  try {
    let resultJsonStr = null;

    if (provider === 'openrouter') {
      // Build OpenRouter vision messages
      let contentParts = [];
      contentParts.push({ type: "text", text: "Extract all text from each carousel slide screenshot. Categorize into heading, subtitle, body, list items, callout, and CTA. Output JSON." });
      for (let img of remixImages) {
        contentParts.push({
          type: "image_url",
          image_url: { url: "data:" + img.mimeType + ";base64," + img.data }
        });
      }

      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: contentParts }
          ],
          response_format: { type: "json_object" }
        }),
        signal: controller.signal
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error("OpenRouter API error (" + res.status + "): " + errText);
      }
      const data = await res.json();
      console.log('[Remix] OpenRouter Response:', data);
      if (data && data.choices && data.choices[0] && data.choices[0].message) {
        resultJsonStr = data.choices[0].message.content;
      } else {
        throw new Error("OpenRouter returned unexpected format: " + JSON.stringify(data));
      }

    } else {
      // Default to Gemini
      let geminiParts = [];
      geminiParts.push({ text: "Extract all text from each carousel slide screenshot. Categorize into heading, subtitle, body, list items, callout, and CTA. Output JSON." });
      for (let img of remixImages) {
        geminiParts.push({
          inline_data: { mime_type: img.mimeType, data: img.data }
        });
      }

      const apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + key;
      console.log('[Remix] Calling Gemini:', apiUrl);

      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: geminiParts }],
          generationConfig: { response_mime_type: "application/json" }
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error("Gemini API error (" + res.status + "): " + errText);
      }

      const data = await res.json();
      console.log('[Remix] Gemini Response:', JSON.stringify(data).substring(0, 500));

      if (data.candidates && data.candidates.length > 0 && data.candidates[0].content && data.candidates[0].content.parts) {
        const textPart = data.candidates[0].content.parts.find(p => typeof p.text === 'string');
        if (textPart) {
          resultJsonStr = textPart.text;
        } else {
          throw new Error("Gemini returned parts but none contained text. Parts: " + JSON.stringify(data.candidates[0].content.parts));
        }
      } else {
        throw new Error("Gemini returned unexpected format. Full response: " + JSON.stringify(data).substring(0, 1000));
      }
    }

    // Safety check
    if (!resultJsonStr || typeof resultJsonStr !== 'string') {
      throw new Error("AI returned empty or non-string result. Got: " + typeof resultJsonStr);
    }

    console.log('[Remix] Raw AI text:', resultJsonStr.substring(0, 500));

    // Clean up markdown fences if present
    resultJsonStr = resultJsonStr.replace(/```json/g, '').replace(/```/g, '').trim();
    const resultData = JSON.parse(resultJsonStr);

    if (resultData && resultData.slides && resultData.slides.length > 0) {
      // Get a template slide for styling (colors, fonts, spacing)
      const templateSlide = (state.textSlides && state.textSlides.length > 0) ? state.textSlides[0] : migrateSlide({});

      const newSlides = resultData.slides.map(aiSlide => {
        let h = aiSlide.heading || 'Untitled Slide';
        // AI might use **bold** or {{braces}} instead of single {braces}
        h = h.replace(/\*\*(.*?)\*\*/g, '{$1}').replace(/\{\{(.*?)\}\}/g, '{$1}');

        return {
          ...templateSlide,
          id: 's_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
          // Map AI fields -> internal field names
          categoryTag: aiSlide.categoryTag || templateSlide.categoryTag || 'SECTION',
          stepLabel: aiSlide.stepLabel || '',
          heading: h,
          subtitle: aiSlide.subtitle || '',
          bodyText: aiSlide.bodyText || '',
          items: Array.isArray(aiSlide.items) ? aiSlide.items.map((it, idx) => {
            if (typeof it === 'string') {
              return { label: String(idx + 1).padStart(2, '0'), text: it };
            }
            return it;
          }) : [],
          itemStyle: aiSlide.itemStyle || 'numbered',
          callout: aiSlide.callout || '',
          ctaButton: aiSlide.ctaButton || '',
          images: []
        };
      });

      if (isAppending) {
        state.remixSlides = state.remixSlides.concat(newSlides);
      } else {
        state.remixSlides = newSlides;
      }

      state.remixGenerated = true;
      state.activeTab = 'remix';
      state.slides = state.remixSlides;
      if (!isAppending) state.currentSlideIndex = 0;
      saveState();

      // Force UI update and show re-upload button by switching to remix tab again
      switchTab('remix');
      showToast("Carousel Cloned Successfully! " + resultData.slides.length + " slides extracted.", "success");
    } else {
      alert("AI did not return a valid carousel format. Response: " + resultJsonStr.substring(0, 200));
    }
  } catch (e) {
    console.error('[Remix] Error:', e);
    if (e.name === 'AbortError') {
      alert('Request timed out after 90 seconds. Try using a smaller image or a different model (e.g. Gemini 1.5 Pro works best for vision tasks).');
    } else {
      alert("Error generating carousel: " + e.message);
    }
  } finally {
    clearInterval(timer);
    clearTimeout(timeoutId);
    btn.disabled = false;
    btn.innerHTML = ogText;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const dropzone = document.getElementById('remixDropzone');
  if (dropzone) {
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.style.borderColor = 'var(--app-accent)'; });
    dropzone.addEventListener('dragleave', (e) => { e.preventDefault(); dropzone.style.borderColor = 'var(--app-border)'; });
    dropzone.addEventListener('drop', (e) => { 
      e.preventDefault(); 
      dropzone.style.borderColor = 'var(--app-border)'; 
      if (window.handleRemixFiles) window.handleRemixFiles(e.dataTransfer.files); 
    });
  }
});


// ——— GLOBAL PASTE LISTENER ———
let pendingPasteImageBase64 = null;

document.addEventListener('paste', (e) => {
  // If user is pasting into a text field, let them, but still check if there's an image.
  // Actually, standard behavior: if focus is on text input, ignore image paste? 
  // Text inputs don't accept images anyway.
  
  const items = (e.clipboardData || e.originalEvent.clipboardData).items;
  let imageFile = null;
  for (let index in items) {
    const item = items[index];
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      imageFile = item.getAsFile();
      break;
    }
  }
  
  if (imageFile) {
    e.preventDefault();
    compressImage(imageFile, 1080, 1080, 0.7).then(base64 => {
      pendingPasteImageBase64 = base64;
      openPasteModal(pendingPasteImageBase64);
    });
  }
});

window.openPasteModal = function(base64) {
  document.getElementById('pastePreviewImg').src = base64;
  const container = document.getElementById('pasteOptionsContainer');
  container.innerHTML = '';
  
  const s = state.slides[state.currentSlideIndex];
  
  // Custom Background
  container.appendChild(createPasteOptionBtn('Set as Global Background', () => {
    state.settings.showcaseBgImage = base64;
    state.settings.bgType = 'custom';
    saveState(); renderAll(); closePasteModal();
  }));
  
  if (state.activeTab === 'showcase') {
    if (s.slideType === 'cover') {
      container.appendChild(createPasteOptionBtn('Set as Cover Image', () => {
        s.coverImage = base64;
        saveState(); renderAll(); closePasteModal();
      }));
    } else if (s.slideType === 'resource' || s.slideType === 'outro' || s.slideType === 'engagement') {
      container.appendChild(createPasteOptionBtn('Set as Mockup Media Image', () => {
        s.mediaType = 'image';
        s.mediaSrc = base64;
        saveState(); renderAll(); closePasteModal();
      }));
    }
    
    container.appendChild(createPasteOptionBtn('Set as Logo', () => {
      s.logoSrc = base64;
      s.showLogo = true;
      saveState(); renderAll(); closePasteModal();
    }));
  } else if (state.activeTab === 'text') {
    container.appendChild(createPasteOptionBtn('Add as Floating Draggable Image', () => {
      const img = new Image();
      img.onload = () => {
        if (!s.images) s.images = [];
        s.images.push({
          id: 'img_' + Date.now(),
          src: base64,
          x: 80, y: 300,
          width: 400, aspectRatio: img.width / img.height,
          opacity: 1, borderRadius: 0,
          layer: 'front',
          shadow: false
        });
        saveState(); renderAll(); closePasteModal();
      };
      img.src = base64;
    }));
  }
  
  container.appendChild(createPasteOptionBtn('Set as Creator Avatar', () => {
    state.settings.avatar = base64;
    saveState(); renderAll(); closePasteModal();
  }));
  
  document.getElementById('pasteModalOverlay').style.display = 'flex';
};

window.closePasteModal = function() {
  document.getElementById('pasteModalOverlay').style.display = 'none';
  pendingPasteImageBase64 = null;
};

function createPasteOptionBtn(text, onClick) {
  const btn = document.createElement('button');
  btn.className = 'btn btn-secondary';
  btn.style.width = '100%';
  btn.style.textAlign = 'left';
  btn.style.justifyContent = 'flex-start';
  btn.innerText = text;
  btn.onclick = onClick;
  return btn;
}
