namespace Application.DTO.Dock;

using Domain.Model.Dock;
using Domain.Model.Vessel;
using System.Collections.Generic;
using System.Linq;

public class DockDTO
{
    public string Id { get; set; }
    public string Location { get; set; }
    public string Name { get; set; }
    public double Length { get; set; }
    public double Depth { get; set; }
    public double MaxDraft { get; set; }
    public ICollection<string> AvailableVesselTypeNames { get; set; }
    
    // Construtor vazio para serialização.
    public DockDTO() {
    }
    
    // Construtor completo.
    public DockDTO(string id, string location, string name, double length, double depth, double maxDraft, ICollection<string> availableVesselTypeNames)
    {
        this.Id = id;
        this.Location = location;
        this.Name = name;
        this.Length = length;
        this.Depth = depth;
        this.MaxDraft = maxDraft;
        this.AvailableVesselTypeNames = availableVesselTypeNames;
    }
    
    // Converte uma entidade de domínio Dock para DockDTO.
    static public DockDTO ToDTO(Dock dock) {
        
        // Converte a coleção de objetos IVesselType para uma lista de strings (nomes/chaves)
        ICollection<string> vesselTypeNames = dock.GetAvailableVesselTypes()
                                                  .Select(vt => vt.GetName())
                                                  .ToList();
        
        DockDTO dto = new DockDTO(
            dock.GetId().Value,         // Extrai o valor 'string' do VO Identifier
            dock.GetLocation().Value,   // Extrai o valor 'string' do VO Location
            dock.GetName(),
            dock.GetLength(),
            dock.GetDepth(),
            dock.GetMaxDraft(),
            vesselTypeNames
        );

        return dto;
    }
    
    // Converte uma lista de entidades de domínio Dock para uma lista de DockDTO.
    static public IEnumerable<DockDTO> ToDTO(IEnumerable<Dock> docks)
    {
        List<DockDTO> dtos = new List<DockDTO>();

        foreach( Dock dock in docks ) {
            DockDTO dto = ToDTO(dock);
            dtos.Add(dto);
        }

        return dtos;
    }
    
    // Converte um DockDTO de volta para uma entidade de domínio Dock.
    static public Dock ToDomain(DockDTO dto, ICollection<IVesselType> availableVesselTypes) {
        
        Dock dock = new Dock(
            dto.Id, 
            dto.Location, 
            dto.Name,
            dto.Length,
            dto.Depth,
            dto.MaxDraft,
            availableVesselTypes
        );

        return dock;
    }
    
    // Atualiza as propriedades simples de uma Dock com base nos dados de um DockDTO.
    static public Dock UpdateToDomain(Dock dock, DockDTO dto) {
        
        dock.UpdateLocation(dto.Location);
        dock.UpdateName(dto.Name);
        dock.UpdateDimensions(dto.Length, dto.Depth, dto.MaxDraft);
        
        return dock;
    }
}