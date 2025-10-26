using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using Domain.Model.Shared;

namespace Domain.Model.StorageArea
{

    public class StorageArea : IStorageArea
    {
        [Key] 
        private Identifier _id;
        
        private string _name;
        private Location _location;
        private StorageAreaType _type;
        private int _maximumCapacityTEUs;
        private int _currentOccupancyTEUs;
        private List<Identifier> _servedDockIds;
        private Dictionary<Identifier, double> _dockDistances;

        public Identifier Id
        {
            get { return _id; }
        }

        public string Name
        {
            get { return _name; }
            set => _name = value;
        }

        public Location Location
        {
            get { return _location; }
            set => _location = value;
        }

        public StorageAreaType Type
        {
            get { return _type; }
            set => _type = value;
        }

        public int MaximumCapacityTEUs
        {
            get { return _maximumCapacityTEUs; }
        }

        public int CurrentOccupancyTEUs
        {
            get { return _currentOccupancyTEUs; }
        }

        public IReadOnlyList<Identifier> ServedDockIds
        {
            get { return _servedDockIds.AsReadOnly(); }
        }

        public IReadOnlyDictionary<Identifier, double> DockDistances
        {
            get { return _dockDistances; }
        }

        private StorageArea() 
        {
            _servedDockIds = new List<Identifier>();
            _dockDistances = new Dictionary<Identifier, double>();
        }

        public StorageArea(string idValue, string locationValue, string name, StorageAreaType type, int maximumCapacityTEUs)
        {
            if (!IsValidParameters(name, maximumCapacityTEUs))
            {
                throw new ArgumentException("Invalid arguments passed to StorageArea constructor. Check Name or Capacity.");
            }

            if (string.IsNullOrWhiteSpace(idValue) || !idValue.StartsWith("STO"))
            {
                throw new ArgumentException("StorageArea ID is invalid. Must start with 'STO' prefix.");
            }

            _id = new Identifier(idValue);
            _location = new Location(locationValue);
            _name = name;
            _type = type;
            _maximumCapacityTEUs = maximumCapacityTEUs;
            _currentOccupancyTEUs = 0;
            _servedDockIds = new List<Identifier>();
            _dockDistances = new Dictionary<Identifier, double>();
        }

        private bool IsValidParameters(string name, int capacity)
        {
            
            if (string.IsNullOrWhiteSpace(name) || name.Length > 100)
            {
                return false;
            }

            if (capacity <= 0)
            {
                return false;
            }
            return true;
        }

        public bool UpdateLocation(string locationValue)
        {
            try
            {
                _location = new Location(locationValue);
                return true;
            }
            catch (ArgumentException)
            {
                return false;
            }
        }

        public bool UpdateName(string name)
        {
            if (string.IsNullOrWhiteSpace(name) || name.Length > 100)
                return false;

            _name = name;
            return true;
        }

        public bool UpdateType(StorageAreaType type)
        {
            _type = type;
            return true;
        }

        public bool UpdateCapacity(int newMaximumCapacity)
        {
            if (newMaximumCapacity <= 0)
                return false;

            if (newMaximumCapacity < _currentOccupancyTEUs)
                return false;

            _maximumCapacityTEUs = newMaximumCapacity;
            return true;
        }

        public bool UpdateOccupancy(int newOccupancy)
        {
            if (newOccupancy < 0)
                return false;

            if (newOccupancy > _maximumCapacityTEUs)
                return false;

            _currentOccupancyTEUs = newOccupancy;
            return true;
        }

        public void AddServedDock(long dockId)
        {
            throw new NotImplementedException();
        }

        public void RemoveServedDock(long dockId)
        {
            throw new NotImplementedException();
        }

        public void SetDockDistance(long dockId, double distanceInMeters)
        {
            throw new NotImplementedException();
        }

        public bool AddServedDock(Identifier dockId)
        {
            if (dockId == null || _servedDockIds.Contains(dockId))
                return false;

            _servedDockIds.Add(dockId);
            return true;
        }

        public bool RemoveServedDock(Identifier dockId)
        {
            if (dockId == null || !_servedDockIds.Contains(dockId))
                return false;

            _servedDockIds.Remove(dockId);
            _dockDistances.Remove(dockId);
            return true;
        }

        public bool SetDockDistance(Identifier dockId, double distanceInMeters)
        {
            if (distanceInMeters < 0)
                return false;

            if (!_servedDockIds.Contains(dockId))
                return false;

            _dockDistances[dockId] = distanceInMeters;
            return true;
        }
        
        public bool ServesAllDocks()
        {
            return _servedDockIds.Count == 0;
        }

        public bool ServesDock(long dockId)
        {
            throw new NotImplementedException();
        }

        public bool ServesDock(Identifier dockId)
        {
            return ServesAllDocks() || _servedDockIds.Contains(dockId);
        }

        public int GetAvailableCapacity()
        {
            return _maximumCapacityTEUs - _currentOccupancyTEUs;
        }

        public double GetOccupancyPercentage()
        {
            return _currentOccupancyTEUs > 0
                ? (double)_currentOccupancyTEUs / _maximumCapacityTEUs * 100
                : 0;
        }

        public double? GetDockDistance(Identifier dockId)
        {
            return _dockDistances.ContainsKey(dockId)
                ? _dockDistances[dockId]
                : null;
        }


        public Identifier GetId()
        {
            return this.Id;
        }

        public Location GetLocation()
        {
            return this.Location;
        }

        public string GetName()
        {
            return this.Name;
        }

        public StorageAreaType GetType()
        {
            return this.Type;
        }

        public int GetMaximumCapacityTEUs()
        {
            return this.MaximumCapacityTEUs;
        }

        public int GetCurrentOccupancyTEUs()
        {
            return this.CurrentOccupancyTEUs;
        }

        public IEnumerable<Identifier> GetServedDockIds()
        {
            return this.ServedDockIds.AsEnumerable();
        }

        public IReadOnlyDictionary<Identifier, double> GetDockDistances()
        {
            return this.DockDistances;
        }
    }
}