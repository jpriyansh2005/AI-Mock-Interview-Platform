import { Link } from 'react-router-dom';
import { RiBriefcaseLine } from 'react-icons/ri';

/**
 * Footer — Site-wide footer component.
 */
const Footer = () => {
  return (
    <footer className="border-t border-gray-200 bg-white py-8 mt-auto">
      <div className="container-app flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-emerald-600 flex items-center justify-center">
            <RiBriefcaseLine className="text-white text-xs" />
          </span>
          <span className="text-sm font-medium text-gray-700">InterviewAI</span>
        </div>
        <p className="text-xs text-gray-400">
          &copy; {new Date().getFullYear()} InterviewAI. All rights reserved.
        </p>
        <div className="flex items-center gap-4">
          <Link to="/" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">
            Privacy
          </Link>
          <Link to="/" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">
            Terms
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
