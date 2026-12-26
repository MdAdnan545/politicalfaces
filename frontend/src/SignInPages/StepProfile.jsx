export default function StepProfile({ data, updateFields, onFinish }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onFinish();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!data.isStudent ? (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Most recent job title</label>
            <input
              type="text"
              required
              value={data.jobTitle}
              onChange={(e) => updateFields({ jobTitle: e.target.value })}
              className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Most recent company</label>
            <input
              type="text"
              required
              value={data.company}
              onChange={(e) => updateFields({ company: e.target.value })}
              className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2]"
            />
          </div>
        </>
      ) : (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">School or College/University</label>
            <input
              type="text"
              required
              value={data.school}
              onChange={(e) => updateFields({ school: e.target.value })}
              className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Degree</label>
            <input
              type="text"
              required
              value={data.degree}
              onChange={(e) => updateFields({ degree: e.target.value })}
              className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2]"
            />
          </div>
        </>
      )}

      <button
        type="submit"
        className="w-full py-2.5 bg-[#0a66c2] hover:bg-[#004182] text-white font-semibold rounded-full transition-colors"
      >
        Complete Profile
      </button>

      <div className="text-center pt-1">
        <button
          type="button"
          onClick={() => updateFields({ isStudent: !data.isStudent })}
          className="text-sm font-semibold text-gray-600 hover:text-gray-900"
        >
          {data.isStudent ? 'I’m not a student' : 'I’m a student'}
        </button>
      </div>
    </form>
  );
}