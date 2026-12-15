
(() => {
  'use strict';

  const API_URL =
    'https://script.google.com/macros/s/AKfycby06esrmx4p5yIDSK3_L9kMazdCuQmN_AoFXCV6AdGQ7CcLZ7x-Et_Dsm8R-dAv0azroA/exec';

  async function postRequest(body) {
    const response = await fetch(API_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}.`);
    }

    return response.json();
  }

  async function healthCheck() {
    try {
      const result = await postRequest({
        action: 'health'
      });

      return result;
    } catch (error) {
      console.error('USFC connection test failed:', error);

      return {
        success: false,
        message: error.message
      };
    }
  }

  async function submitApplication(payload) {
    const result = await postRequest({
      action: 'submitEmploymentApplication',
      payload
    });

    if (!result.success) {
      const error = new Error(
        result.message || 'Application submission failed.'
      );

      error.code = result.code || 'SUBMISSION_FAILED';
      error.fieldErrors = result.fieldErrors || {};

      throw error;
    }

    return result;
  }

  window.USFC_API = {
    healthCheck,
    submitApplication
  };
})();
