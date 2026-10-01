// TanStack Query keys. Invalidate by prefix, e.g. { queryKey: ['admin', 'courses'] }.
export const queryKeys = {
  me: ['auth', 'me'],
  admin: {
    courses: (params = {}) => ['admin', 'courses', params],
    course: (id) => ['admin', 'course', String(id)],
    categories: ['admin', 'categories'],
    teachers: ['admin', 'teachers'],
    paymentMethods: ['admin', 'payment-methods'],
    settings: ['admin', 'settings'],
  },
}
