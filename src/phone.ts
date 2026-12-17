/** True in the phone layout. Keep in step with the max-width rules in rooms.css and parts.css. */
const query = typeof matchMedia === 'undefined' ? null : matchMedia('(max-width: 899px)');

export const isPhone = (): boolean => query?.matches ?? false;
