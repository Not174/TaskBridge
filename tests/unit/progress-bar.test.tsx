import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ProgressBar from '@/components/ProgressBar';

describe('ProgressBar component', () => {
  it('renders all 7 POSTER steps in horizontal mode', () => {
    render(<ProgressBar currentStep="POSTED" role="POSTER" />);

    const expectedSteps = [
      'Application Accepted',
      'Contact & Coordination',
      'Work in Progress',
      'Completed',
      'Payment Processing',
      'Finished',
      'Feedback',
    ];

    for (const label of expectedSteps) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
  });

  it('renders Completed and Current stage labels in vertical POSTER mode', () => {
    render(<ProgressBar currentStep="WORK_IN_PROGRESS" role="POSTER" isVertical />);

    expect(screen.getByText('Current stage')).toBeInTheDocument();
    expect(screen.getAllByText('Completed').length).toBe(3);
  });

  it('renders all 8 SEEKER steps', () => {
    render(<ProgressBar currentStep="REVIEWING" role="SEEKER" isVertical />);

    const expectedSteps = [
      'Assignment Accepted',
      'Review Details',
      'Contact the Applicant',
      'Work in Progress',
      'Task Completed',
      'Payment Processing',
      'Task Finished',
      'Feedback',
    ];

    for (const label of expectedSteps) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText('Current stage')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });
});
