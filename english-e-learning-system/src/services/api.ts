const API_BASE = '/api';

export async function request<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; message?: string }> {
  const token = localStorage.getItem('elearning_token');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const contentType = response.headers.get('content-type') || '';
    const rawText = await response.text();
    let data: any = {};

    if (rawText) {
      if (contentType.includes('application/json')) {
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(`Dữ liệu JSON từ máy chủ không hợp lệ (${response.status}).`);
        }
      } else {
        if (!response.ok) {
          throw new Error(`Lỗi máy chủ (${response.status}): Endpoint ${endpoint} chưa được khai báo hoặc backend chưa chạy.`);
        }
        throw new Error(`Phản hồi không phải JSON: ${rawText.slice(0, 80)}...`);
      }
    } else if (!response.ok) {
      throw new Error(`Lỗi máy chủ (${response.status}): Phản hồi rỗng từ ${endpoint}. Hãy kiểm tra terminal chạy backend.`);
    }

    if (!response.ok) {
      // If 401 Unauthorized, handle expired token
      if (response.status === 401 && token) {
        localStorage.removeItem('elearning_token');
        localStorage.removeItem('elearning_user');
      }
      throw new Error(data.message || 'Yêu cầu không thành công.');
    }

    return data;
  } catch (error: any) {
    throw new Error(error.message || 'Không thể kết nối đến máy chủ.');
  }
}
