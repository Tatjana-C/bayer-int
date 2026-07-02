const statusButton = document.getElementById('load-status');
const statusOutput = document.getElementById('status-output');

statusButton.addEventListener('click', async () => {
  statusOutput.textContent = 'Loading...';

  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    statusOutput.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    statusOutput.textContent = `Request failed: ${error.message}`;
  }
});
