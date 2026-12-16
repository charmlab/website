require 'uri'

module Jekyll
  class PaperPages < Generator
    SOURCES = {
      'arxiv.org' => 'arXiv',
      'openreview.net' => 'OpenReview',
      'dl.acm.org' => 'ACM Digital Library',
      'www.nature.com' => 'Nature',
      'proceedings.mlr.press' => 'PMLR',
      'ojs.aaai.org' => 'AAAI',
      'proceedings.neurips.cc' => 'NeurIPS',
      'ieeexplore.ieee.org' => 'IEEE Xplore',
      'openjournals.uwaterloo.ca' => 'Waterloo Open Journals',
      'link.springer.com' => 'SpringerLink',
      'aclanthology.org' => 'ACL Anthology',
      'opg.optica.org' => 'Optica'
    }.freeze

    def generate(site)
      seen = {}
      site.data.fetch('publications').fetch('papers').each do |paper|
        slug = paper.fetch('slug')
        raise "Invalid or duplicate paper slug: #{slug}" unless slug.match?(/\A[a-z0-9-]+\z/) && !seen[slug]
        seen[slug] = true
        dir = File.join(site.config.fetch('lab_path'), 'papers', slug)
        paper['detail_url'] = "#{dir}/"
        host = URI.parse(paper.fetch('paper_pdf')).host
        paper['source'] = SOURCES.fetch(host, host)

        page = PageWithoutAFile.new(site, site.source, dir.delete_prefix('/'), 'index.html')
        page.data.merge!('layout' => 'lab', 'nav' => 'research', 'paper' => paper,
                         'title' => paper.fetch('title'), 'description' => paper.fetch('tldr'))
        site.pages << page
      end
    end
  end
end
