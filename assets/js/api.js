
(() => {
  'use strict';

  const API_URL =
    'https://script.google.com/macros/s/AKfycby06esrmx4p5yIDSK3_L9kMazdCuQmN_AoFXCV6AdGQ7CcLZ7x-Et_Dsm8R-dAv0azroA/exec';

  async function healthCheck() {
    try {
      const response = await fetch(
        `${API_URL}?action=health`,
        { method: 'GET', redirect: 'follow' }
      );

      if (!response.ok) throw new Error('Backend unavailable');

      return await response.json();
    } catch (error) {
      console.error('USFC API health check:', error);
      return { success: false, message: error.message };
    }
  }

  async function submitApplication(payload) {
    const response = await fetch(API_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        action: 'submitEmploymentApplication',
        payload
      })
    });

    if (!response.ok) {
      throw new Error('Application service unavailable.');
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.message || 'Application submission failed.');
    }

    return result.result;
  }

  window.USFC_API = {
    healthCheck,
    submitApplication
  };
})();
