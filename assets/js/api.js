
(() => {
  'use strict';

  const API_URL =
    'https://usfc-employment-api.kephacheps55.workers.dev/';

  async function postRequest(body) {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(body),
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`Application server returned HTTP ${response.status}.`);
    }

    const result = await response.json();

    if (!result || typeof result !== 'object') {
      throw new Error('Invalid response from application server.');
    }

    return result;
  }

  async function healthCheck() {
    try {
      return await postRequest({
        action: 'health'
      });
    } catch (error) {
      console.error('USFC health check:', error);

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
      throw error;
    }

    return result;
  }

  window.USFC_API = {
    healthCheck,
    submitApplication
  };

})();
