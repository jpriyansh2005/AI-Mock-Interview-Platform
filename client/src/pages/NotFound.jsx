import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import { RiArrowLeftLine } from 'react-icons/ri';

/**
 * NotFound — 404 error page.
 */
const NotFound = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
      <p className="text-6xl font-bold text-gray-200 mb-4">404</p>
      <h1 className="text-xl font-bold text-gray-900 mb-2">Page not found</h1>
      <p className="text-sm text-gray-500 mb-8 text-center max-w-sm">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <Link to="/">
        <Button variant="secondary">
          <RiArrowLeftLine />
          Back to home
        </Button>
      </Link>
    </div>
  );
};

export default NotFound;
