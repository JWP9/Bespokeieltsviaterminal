import { useState } from 'react';
import { ChevronDown, ChevronUp, Headphones, BookOpen, PenTool, Mic, Clock, FileText, Award } from 'lucide-react';

interface Section {
  id: string;
  title: string;
  icon: React.ElementType;
  duration: string;
  parts: string;
  questions: string;
  description: string;
  tips: string[];
}

interface BandDescriptor {
  band: number;
  listening: string;
  reading: string;
  writing: string;
  speaking: string;
}

export default function ExamGuide() {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [expandedBand, setExpandedBand] = useState<number | null>(null);

  const sections: Section[] = [
    {
      id: 'listening',
      title: 'Listening',
      icon: Headphones,
      duration: '30 minutes',
      parts: '4 parts',
      questions: '40 questions',
      description: 'The Listening test consists of four recordings of native English speakers and a series of questions.',
      tips: [
        'Read questions carefully before the audio plays',
        'Listen for keywords and synonyms',
        'Pay attention to signpost words like "however", "furthermore"',
        'Write answers as you listen, you only hear each recording once',
        'Use correct spelling as incorrect spelling will be marked wrong',
      ],
    },
    {
      id: 'reading',
      title: 'Reading',
      icon: BookOpen,
      duration: '60 minutes',
      parts: '3 passages',
      questions: '40 questions',
      description: 'The Reading test contains three long texts which range from descriptive and factual to discursive and analytical.',
      tips: [
        'Skim the passage first to get the general idea',
        'Read questions before detailed reading',
        'Look for paraphrased information, not exact matches',
        'Manage your time - approximately 20 minutes per passage',
        'All answers come from the text, not your general knowledge',
      ],
    },
    {
      id: 'writing',
      title: 'Writing',
      icon: PenTool,
      duration: '60 minutes',
      parts: '2 tasks',
      questions: 'Task 1: 150 words, Task 2: 250 words',
      description: 'The Writing test requires you to complete two tasks. Task 1 is a report based on visual information, Task 2 is an essay.',
      tips: [
        'Spend about 20 minutes on Task 1 and 40 minutes on Task 2',
        'Plan your answer before writing (2-3 minutes)',
        'Task 2 carries more weight in scoring',
        'Write a clear introduction, body paragraphs, and conclusion',
        'Use a variety of sentence structures and vocabulary',
        'Leave time to check grammar, spelling, and punctuation',
      ],
    },
    {
      id: 'speaking',
      title: 'Speaking',
      icon: Mic,
      duration: '11-14 minutes',
      parts: '3 parts',
      questions: 'Interview, Long turn, Discussion',
      description: 'The Speaking test is a face-to-face interview with an examiner consisting of three parts.',
      tips: [
        'Part 1: Answer questions about familiar topics naturally',
        'Part 2: Use the preparation time (1 minute) effectively',
        'Part 3: Give extended answers with reasons and examples',
        'Speak clearly and at a natural pace',
        'Don\'t memorize answers - examiners can tell',
        'It\'s okay to ask for clarification if needed',
      ],
    },
  ];

  const bandDescriptors: BandDescriptor[] = [
    {
      band: 9,
      listening: 'Expert user: Can understand with ease virtually everything heard, including complex, abstract arguments. Has full operational command with complete understanding of explicit and implicit meaning.',
      reading: 'Expert user: Can understand with ease virtually everything read. Has full operational command and can make subtle distinctions of meaning even in complex or unfamiliar contexts.',
      writing: 'Expert user: Fully addresses all task requirements. Message can be followed effortlessly with skillful paragraphing. Full flexibility and precise vocabulary use. Wide range of structures with full flexibility and control. Extremely rare minor errors.',
      speaking: 'Expert user: Fluent with only rare repetition or self-correction. Uses full range of vocabulary with precise and idiomatic language. Wide range of structures used accurately. Full range of pronunciation features with effortless intelligibility.',
    },
    {
      band: 8,
      listening: 'Very good user: Can understand complex extended speech with ease. Handles complex, detailed argumentation well and recognizes speaker attitudes and opinions. Occasional inaccuracies in understanding may occur in unfamiliar or complex contexts.',
      reading: 'Very good user: Can understand complex, detailed texts with good comprehension. Handles complex and detailed argumentation well. Occasional inaccuracies may occur in unfamiliar contexts but overall understanding is thorough.',
      writing: 'Very good user: Appropriately and sufficiently addresses the task. Information logically sequenced with well-managed cohesion. Wide vocabulary resource used fluently with skillful use of uncommon/idiomatic items. Wide range of structures flexibly and accurately used with error-free sentences common.',
      speaking: 'Very good user: Fluent with occasional repetition or self-correction. Wide vocabulary range used flexibly with skillful use of less common and idiomatic items. Wide range of structures flexibly used. Wide range of pronunciation features with easy intelligibility.',
    },
    {
      band: 7,
      listening: 'Good user: Can understand extended speech on both familiar and unfamiliar topics. Generally handles complex language well and follows detailed reasoning in familiar contexts. Occasional inaccuracies may occur in unfamiliar or complex situations.',
      reading: 'Good user: Can understand complex argumentation and detailed reasoning in familiar contexts. Generally handles complex language well. May show occasional inaccuracies when dealing with unfamiliar topics or complex ideas.',
      writing: 'Good user: Addresses requirements of task with clear progression. Range of cohesive devices used flexibly but with some inaccuracies. Sufficient vocabulary with some less common items and awareness of style and collocation. Variety of complex structures used with good control and frequent error-free sentences.',
      speaking: 'Good user: Speaks at length without noticeable effort. Some hesitation, repetition or self-correction may occur mid-sentence. Flexible vocabulary use with some less common items. Range of structures used flexibly. Generally clear pronunciation throughout.',
    },
    {
      band: 6,
      listening: 'Competent user: Can understand main ideas of straightforward speech on familiar topics. Generally effective command despite some inaccuracies and misunderstandings. May have difficulty with complex language or unfamiliar topics.',
      reading: 'Competent user: Can understand main ideas of complex text. Generally effective command of language despite some inaccuracies and misunderstandings. Can handle straightforward language well and understand general meaning in familiar contexts.',
      writing: 'Competent user: Focuses on task requirements with appropriate format. Information generally arranged coherently. Cohesive devices used to some good effect but may be faulty or mechanical. Generally adequate vocabulary with generally clear meaning. Mix of simple and complex sentence forms used but with limited flexibility.',
      speaking: 'Competent user: Able to keep going with willingness to produce long turns. Coherence may be lost at times due to hesitation or self-correction. Sufficient vocabulary for topics at length. Mix of simple and complex sentence forms. Generally understandable with some mispronunciations.',
    },
    {
      band: 5,
      listening: 'Modest user: Can cope with overall meaning in most familiar situations. Partial command of language with frequent mistakes. Can handle basic meaning but has considerable difficulty with complex ideas or unfamiliar contexts.',
      reading: 'Modest user: Partial command of language. Can cope with overall meaning in most situations but likely to make many mistakes. Can handle basic meaning in straightforward situations but has difficulty with complex language or unfamiliar topics.',
      writing: 'Modest user: Generally addresses task requirements. Organization evident but not wholly logical with lack of overall progression. Limited/overuse of cohesive devices with some inaccuracy. Limited but minimally adequate vocabulary. Range of structures limited and repetitive with complex sentences attempted but often faulty.',
      speaking: 'Modest user: Usually able to keep going but relies on repetition and self-correction. Hesitations often linked to mid-sentence searches for basic words and grammar. Sufficient vocabulary for familiar topics with limited flexibility. Basic sentences fairly well controlled. Some mispronunciations but generally understandable.',
    },
    {
      band: 4,
      listening: 'Limited user: Basic competence limited to familiar situations. Can understand basic meaning in straightforward contexts but frequently shows misunderstanding. Has difficulty with anything beyond simple, concrete information.',
      reading: 'Limited user: Basic competence limited to familiar situations. Frequently shows misunderstanding. Can only understand basic meaning in very familiar contexts and struggles with anything beyond simple, concrete information.',
      writing: 'Limited user: Attempts to address task but response may be tangential. Information evident but not arranged coherently with no clear progression. Basic cohesive devices used, may be inaccurate or repetitive. Limited and inadequate vocabulary. Very limited range of structures with simple sentences predominating and frequent errors.',
      speaking: 'Limited user: Unable to keep going without noticeable pauses. Speech may be slow with frequent repetition. Sufficient vocabulary for familiar topics only. Can produce basic sentences, some error-free, but overall structures are repetitive. Frequent mispronunciations cause some lack of clarity.',
    },
    {
      band: 3,
      listening: 'Extremely limited user: Can understand only general meaning in very familiar situations. Frequent breakdowns in communication. Great difficulty with even basic information unless in highly familiar contexts.',
      reading: 'Extremely limited user: Conveys and understands only general meaning in very familiar situations. Frequent breakdowns in communication. Can only handle very simple texts on highly familiar topics.',
      writing: 'Extremely limited user: Response does not adequately address task. No apparent logical organization with ideas difficult to relate. Minimal use of sequencers or cohesive devices. Inadequate vocabulary with very limited control. Sentence forms attempted but errors predominate, preventing most meaning from coming through.',
      speaking: 'Extremely limited user: Frequent, sometimes long pauses while searching for words. Limited ability to link simple sentences. Frequently unable to convey basic message. Very limited vocabulary, primarily for personal information. Basic sentences attempted but errors are numerous. Speech difficult to understand.',
    },
    {
      band: 2,
      listening: 'Intermittent user: Great difficulty understanding even the most basic spoken English. Can only understand isolated words or very short, simple phrases. Communication is extremely limited even in familiar contexts.',
      reading: 'Intermittent user: Great difficulty understanding even the most basic information. No real communication possible except in the most basic situations. Can only understand isolated words or very short phrases.',
      writing: 'Intermittent user: Content barely relates to task. Little relevant message. Little evidence of control of organizational features. Extremely limited vocabulary with few recognizable strings apart from memorized phrases. Little or no evidence of sentence forms except memorized phrases.',
      speaking: 'Intermittent user: Lengthy pauses before nearly every word. Isolated words may be recognizable but speech has virtually no communicative significance. Very limited vocabulary with isolated words or memorized utterances. No evidence of basic sentence forms. Often unintelligible.',
    },
    {
      band: 1,
      listening: 'Non-user: Essentially no ability to understand spoken English beyond possibly recognizing a few isolated words. Cannot engage with the language in any meaningful way.',
      reading: 'Non-user: Essentially no ability to use language. Cannot understand connected text. May only recognize occasional isolated words.',
      writing: 'Non-user: Content wholly unrelated to task. Writing fails to communicate any message. No resource apparent except a few isolated words. No rateable language evident.',
      speaking: 'Non-user: Essentially no communication possible. Speech is totally incoherent. No vocabulary resource except a few isolated words. No rateable language unless memorized. Unintelligible.',
    },
    {
      band: 0,
      listening: 'Did not attempt the test or produced no assessable information.',
      reading: 'Did not attempt the test or produced no assessable information.',
      writing: 'Did not attempt the test or produced no assessable information.',
      speaking: 'Did not attempt the test or produced no assessable information.',
    },
  ];

  const toggleSection = (id: string) => {
    setExpandedSection(expandedSection === id ? null : id);
  };

  const toggleBand = (band: number) => {
    setExpandedBand(expandedBand === band ? null : band);
  };

  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-800 mb-4">IELTS Exam Guide</h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Comprehensive guide to understanding the IELTS exam structure and achieving your target band score
          </p>
        </div>

        <div className="bg-gradient-to-br from-teal-50 to-blue-50 rounded-2xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
            <FileText className="w-8 h-8 text-teal-600 mr-3" />
            Band Score Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-md">
              <h3 className="font-semibold text-lg text-gray-800 mb-3">Scoring System</h3>
              <p className="text-gray-600 mb-4">
                IELTS scores range from 0 to 9 in 0.5 band increments. Your overall band score is the average of your four skill scores, rounded to the nearest half or whole band.
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-700">Band 9:</span>
                  <span className="text-gray-600">Expert User</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700">Band 7-8:</span>
                  <span className="text-gray-600">Good/Very Good User</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700">Band 5-6:</span>
                  <span className="text-gray-600">Modest/Competent User</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700">Band 0-4:</span>
                  <span className="text-gray-600">Limited User</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md">
              <h3 className="font-semibold text-lg text-gray-800 mb-3">Total Test Duration</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-teal-50 rounded-lg">
                  <Clock className="w-5 h-5 text-teal-600" />
                  <span className="text-gray-700">Total Time:</span>
                  <span className="font-semibold text-gray-800">2 hours 45 minutes</span>
                </div>
                <p className="text-gray-600 text-sm">
                  The Listening, Reading, and Writing tests are completed in one sitting. The Speaking test may be on the same day or up to a week before or after the other tests.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-3xl font-bold text-gray-800 mb-6">Test Structure</h2>
          {sections.map((section) => {
            const Icon = section.icon;
            const isExpanded = expandedSection === section.id;

            return (
              <div
                key={section.id}
                className="bg-white rounded-xl shadow-md overflow-hidden transition-all hover:shadow-lg"
              >
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full p-6 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-blue-600 rounded-lg flex items-center justify-center">
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold text-gray-800">{section.title}</h3>
                      <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-600">
                        <span className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {section.duration}
                        </span>
                        <span>{section.parts}</span>
                        <span>{section.questions}</span>
                      </div>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-6 h-6 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-6 h-6 text-gray-400" />
                  )}
                </button>

                {isExpanded && (
                  <div className="px-6 pb-6 border-t border-gray-100 animate-fade-in">
                    <div className="pt-6 space-y-6">
                      <div>
                        <h4 className="font-semibold text-gray-800 mb-2">Overview</h4>
                        <p className="text-gray-600">{section.description}</p>
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-800 mb-3">Essential Tips</h4>
                        <ul className="space-y-3">
                          {section.tips.map((tip, index) => (
                            <li key={index} className="flex items-start">
                              <div className="w-6 h-6 bg-teal-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                <span className="text-teal-600 text-sm font-semibold">{index + 1}</span>
                              </div>
                              <span className="ml-3 text-gray-700">{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-gradient-to-r from-teal-50 to-blue-50 p-4 rounded-lg">
                        <p className="text-sm text-gray-700">
                          <strong>Pro Tip:</strong> Practice this section regularly using our resources and track your progress to identify areas for improvement.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 mb-12">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Award className="w-12 h-12 text-teal-600" />
            </div>
            <h2 className="text-4xl font-bold text-gray-800 mb-4">IELTS Band Descriptors</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Detailed criteria for each band score across all four skills
            </p>
          </div>

          <div className="space-y-3">
            {bandDescriptors.map((descriptor) => {
              const isExpanded = expandedBand === descriptor.band;
              const getBandColor = (band: number) => {
                if (band >= 8) return 'from-green-600 to-green-700';
                if (band >= 6) return 'from-teal-600 to-blue-600';
                if (band >= 4) return 'from-yellow-600 to-orange-600';
                return 'from-gray-600 to-gray-700';
              };

              return (
                <div
                  key={descriptor.band}
                  className="bg-white rounded-xl shadow-md overflow-hidden transition-all hover:shadow-lg"
                >
                  <button
                    onClick={() => toggleBand(descriptor.band)}
                    className="w-full p-5 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className={`w-16 h-16 bg-gradient-to-br ${getBandColor(descriptor.band)} rounded-lg flex items-center justify-center text-white text-2xl font-bold shadow-md`}>
                        {descriptor.band}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">
                          Band {descriptor.band}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {descriptor.band === 9 && 'Expert User'}
                          {descriptor.band === 8 && 'Very Good User'}
                          {descriptor.band === 7 && 'Good User'}
                          {descriptor.band === 6 && 'Competent User'}
                          {descriptor.band === 5 && 'Modest User'}
                          {descriptor.band === 4 && 'Limited User'}
                          {descriptor.band === 3 && 'Extremely Limited User'}
                          {descriptor.band === 2 && 'Intermittent User'}
                          {descriptor.band === 1 && 'Non User'}
                          {descriptor.band === 0 && 'Did Not Attempt'}
                        </p>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-6 h-6 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-6 h-6 text-gray-400" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="px-6 pb-6 border-t border-gray-100 animate-fade-in">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
                        <div className="bg-gradient-to-br from-teal-50 to-teal-100 p-4 rounded-lg">
                          <div className="flex items-center space-x-2 mb-3">
                            <Headphones className="w-5 h-5 text-teal-600" />
                            <h4 className="font-semibold text-gray-800">Listening</h4>
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed">{descriptor.listening}</p>
                        </div>

                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg">
                          <div className="flex items-center space-x-2 mb-3">
                            <BookOpen className="w-5 h-5 text-blue-600" />
                            <h4 className="font-semibold text-gray-800">Reading</h4>
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed">{descriptor.reading}</p>
                        </div>

                        <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg">
                          <div className="flex items-center space-x-2 mb-3">
                            <PenTool className="w-5 h-5 text-green-600" />
                            <h4 className="font-semibold text-gray-800">Writing</h4>
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed">{descriptor.writing}</p>
                        </div>

                        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg">
                          <div className="flex items-center space-x-2 mb-3">
                            <Mic className="w-5 h-5 text-orange-600" />
                            <h4 className="font-semibold text-gray-800">Speaking</h4>
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed">{descriptor.speaking}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-12 bg-gradient-to-r from-teal-600 to-blue-600 rounded-2xl p-8 text-white text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Practicing?</h2>
          <p className="text-blue-100 mb-6 max-w-2xl mx-auto">
            Access our comprehensive resources and practice materials designed to help you excel in every section of the IELTS exam.
          </p>
          <button className="px-8 py-4 bg-white text-teal-600 rounded-lg font-semibold text-lg hover:shadow-2xl hover:scale-105 transition-all">
            Explore Resources
          </button>
        </div>
      </div>
    </div>
  );
}
