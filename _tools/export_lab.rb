# One-time split. Never overwrite a lab checkout or copy personal site history.
require 'fileutils'
require 'yaml'
root = File.expand_path('..', __dir__)
out = File.expand_path(ARGV.fetch(0))
abort 'Choose a new directory outside the personal site.' if File.exist?(out) || out.start_with?(root + '/')
Dir.chdir(root) do
  files = %w[
    .github/workflows/pages.yml .gitignore Gemfile Gemfile.lock sitemap.xml
    _data/group.yaml _data/lab.yml _data/publications.yaml _posts _layouts/lab.html
    _includes/google_analytics.html _includes/member_card.html _includes/paper_card.html
    _plugins/papers.rb
    _includes/paper_detail.html _includes/paper_resources.html
    _includes/tldr.html _includes/paper_metric.html _includes/paper_award.html _includes/spiral.html
    _includes/join.html _includes/join_icon.html
    _includes/portfolio.html _includes/socials.html _includes/lab_questions.html _includes/capability_gap.html
    assets/portfolio.css assets/portfolio.js assets/analytics.js assets/fonts
    assets/slides/causalxai.pdf assets/profile-pics/toronto.png
    libs/icon.png libs/external/font-awesome-4.7.0 libs/external/academicons-1.8.6
  ]
  YAML.load_file('_data/group.yaml').values.flatten.each do |person|
    image = person['image']
    next unless image && !image.end_with?('/male.jpg', '/female.jpg')
    abort "Unexpected image path: #{image}" unless image.match?(%r{\A/assets/profile-pics/[\w.-]+\.(?:webp|jpe?g|png)\z}i)
    files << image.delete_prefix('/')
  end
  files.uniq.each do |file|
    dest = File.join(out, file)
    FileUtils.mkdir_p(File.dirname(dest))
    FileUtils.cp_r(file, dest)
  end
  File.write("#{out}/index.html", File.read('research.html').sub('permalink: /research/', 'permalink: /'))
  info = YAML.load_file('_data/main_info.yaml')
  fields = %w[name twitter linkedin github youtube instagram medium google_scholar google_analytics_tracking_id]
  File.write("#{out}/_data/main_info.yaml", info.slice(*fields).to_yaml)
  File.write("#{out}/_config.yml", <<~CONFIG)
    url: https://research.amirhkarimi.com
    personal_url: https://amirhkarimi.com
    lab_path: /
    permalink: /blog/:title/
    exclude: [README.md, Gemfile, Gemfile.lock, vendor]
  CONFIG
  File.write("#{out}/CNAME", "research.amirhkarimi.com\n")
  FileUtils.cp('_tools/lab-readme.md', "#{out}/README.md")
end
