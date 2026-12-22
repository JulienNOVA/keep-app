export function initSearchBar({ inputEl, clearEl, onSearch }) {
  let timer = null;
  inputEl.addEventListener('input', () => {
    const val = inputEl.value;
    clearEl.classList.toggle('hidden', !val);
    clearTimeout(timer);
    timer = setTimeout(() => onSearch(val), 120);
  });
  clearEl.addEventListener('click', () => {
    inputEl.value = '';
    clearEl.classList.add('hidden');
    onSearch('');
    inputEl.focus();
  });
}
