const form = document.querySelector('#newsletter-form');
const message = document.querySelector('#form-message');

form?.addEventListener('submit', (event) => {
  event.preventDefault();
  const email = document.querySelector('#email');
  if (!email.value) return;
  message.textContent = 'Grazie. Ti scriveremo solo quando avremo qualcosa di sensato da raccontare.';
  message.style.color = '#48a9ce';
  email.value = '';
});

const steps = document.querySelectorAll('.step');
steps.forEach((step) => {
  step.addEventListener('mouseenter', () => {
    steps.forEach((item) => item.classList.remove('active'));
    step.classList.add('active');
  });
});

const cards = document.querySelectorAll('.feature-card');
const current = document.querySelector('.carousel-current');
const progress = document.querySelector('.carousel-line i');
const carouselButtons = document.querySelectorAll('.carousel-button');
let activeCard = 0;
const totalCards = cards.length;

function showCard(index) {
  cards.forEach((card, cardIndex) => {
    card.classList.toggle('is-active', cardIndex === index);
    card.classList.toggle('is-prev', cardIndex === (index - 1 + totalCards) % totalCards);
    card.classList.toggle('is-next', cardIndex === (index + 1) % totalCards);
  });
  current.textContent = String(index + 1).padStart(2, '0');
  progress.style.width = `${((index + 1) / totalCards) * 100}%`;
}

function moveCarousel(direction) {
  activeCard = (activeCard + direction + totalCards) % totalCards;
  showCard(activeCard);
}

carouselButtons.forEach((button) => {
  button.addEventListener('click', () => moveCarousel(button.dataset.direction === 'next' ? 1 : -1));
});

if (cards.length) showCard(0);

const donationOptions = document.querySelectorAll('.donation-option');
const donationLink = document.querySelector('#donation-link');
donationOptions.forEach((option) => {
  option.addEventListener('click', () => {
    donationOptions.forEach((item) => item.classList.remove('is-selected'));
    option.classList.add('is-selected');
    const amount = option.dataset.amount;
    donationLink.textContent = `Sostieni con ${amount} € ↗`;
    donationLink.href = `mailto:ciao@cueflow.it?subject=Vorrei%20sostenere%20Cueflow%20con%20${amount}%20euro`;
  });
});
