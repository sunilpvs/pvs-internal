import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LmsLayout from './pages/lms/LmsLayout';

jest.mock('react-router-dom', () => ({
  MemoryRouter: ({ children }) => <div>{children}</div>,
  NavLink: ({ children, to }) => <a href={to}>{children}</a>,
  Outlet: () => null,
}), { virtual: true });

test('does not include the legacy modification workflow in the LMS layout', () => {
  render(
    <MemoryRouter initialEntries={['/lms/dashboard']}>
      <LmsLayout />
    </MemoryRouter>
  );

  expect(screen.queryByText(/create modification/i)).not.toBeInTheDocument();
  expect(screen.getByText(/approval inbox/i)).toBeInTheDocument();
});
