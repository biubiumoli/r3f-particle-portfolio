// Edit this file to set your hub's bio. The NoteTag component reads it.

export const catBio = {
  name: 'Your Name',
  tagline: 'your tagline here',
  role: '一句话角色 / role',
  body: [
    'First bio paragraph — replace me.',
    'Second bio paragraph — replace me.',
  ],
  // Add your contact links here, e.g.:
  //   { label: 'email',  href: 'mailto:you@example.com' },
  //   { label: 'github', href: 'https://github.com/your-handle' },
  // Empty array → NoteTag renders the bio card without a links footer.
  links: [] as { label: string; href: string }[],
}

export type Bio = typeof catBio
