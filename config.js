window.CARE_LOG_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCrc8VkeAzXAMzeTZp-NblqVsg7EAreH64",
    authDomain: "care-log-3d05a.firebaseapp.com",
    projectId: "care-log-3d05a",
    storageBucket: "care-log-3d05a.firebasestorage.app",
    messagingSenderId: "270131122577",
    appId: "1:270131122577:web:87f4dd30cf5137d3560a30"
  }
};

window.DAYBOOK_DEMO = {
  firebase: {
    apiKey: "AIzaSyCmMTCjYw-JR1sUjxkYLYGAlDWMp1nah2s",
    authDomain: "daybook-demo-34eae.firebaseapp.com",
    projectId: "daybook-demo-34eae",
    storageBucket: "daybook-demo-34eae.firebasestorage.app",
    messagingSenderId: "405083142629",
    appId: "1:405083142629:web:b47df53a8644fb73cbd70c"
  },
  email: "guest@daybook.demo",
  password: "Password"
};

window.DAYBOOK_PUSH = { publicKey: "BJ33RgWZAU7jOB8esjGKGMB2yPSXU42KmFEQX3Tn1DgntHaZDT16xKz6HdTAvVZyV1Bu0oX_A_TWVBf20Q93xMs" };

window.DAYBOOK_BRIDGE = { url: "https://bridge.mymedicaldaybook.co.uk" };

window.DAYBOOK_CONTACT = { email: "support@mymedicaldaybook.co.uk" };
if (typeof document !== 'undefined') setTimeout(function () {
  var cover = document.getElementById('opener'), foot = cover && cover.querySelector('.opener-top');
  if (!foot || cover.hidden || cover.classList.contains('is-leaving') || foot.querySelector('.opener-slow')) return;
  var line = document.createElement('span');
  line.className = 'opener-slow';
  line.textContent = 'Still loading. Check the signal, then close Daybook and open it again.';
  foot.appendChild(line);
}, 15000);
