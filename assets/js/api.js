(() => {
  'use strict';

  const API_URL =
    'https://script.google.com/macros/s/AKfycby06esrmx4p5yIDSK3_L9kMazdCuQmN_AoFXCV6AdGQ7CcLZ7x-Et_Dsm8R-dAv0azroA/exec';

  const HEALTH_TIMEOUT_MS = 30000;
  const SUBMIT_TIMEOUT_MS = 180000; // uploads + PDF + emails can be slow

  // Apps Script cannot answer CORS preflight requests, so keep the
  // Content-Type as text/plain and send no custom headers.
  async function postRequest(body, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        redirect: 'follow',
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(
          `Application server returned HTTP ${response.status}.`
        );
      }

      let result;
      try {
        result = await response.json();
      } catch (parseError) {
        throw new Error('Invalid response from application server.');
      }

      if (!result || typeof result !== 'object') {
        throw new Error('Invalid response from application server.');
      }

      return result;

    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error(
          'The server took too long to respond. Please check your ' +
          'connection and try again.'
        );
      }
      throw error;

    } finally {
      clearTimeout(timer);
    }
  }

  async function healthCheck() {
    try {
      return await postRequest({ action: 'health' }, HEALTH_TIMEOUT_MS);
    } catch (error) {
      console.error('USFC health check:', error);
      return { success: false, message: error.message };
    }
  }

  async function submitApplication(payload) {
    const result = await postRequest({
      action: 'submitEmploymentApplication',
      payload
    }, SUBMIT_TIMEOUT_MS);

    if (!result.success) {
      const error = new Error(
        result.message || 'Application submission failed.'
      );

      error.code = result.code || 'SUBMISSION_FAILED';
      error.fieldErrors = result.fieldErrors || null;
      error.applicationNumber = result.applicationNumber || '';
      throw error;
    }

    return result;
  }

  window.USFC_API = { healthCheck, submitApplication };

})();
